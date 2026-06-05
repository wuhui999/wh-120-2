import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Save,
  Send,
  Search,
  FileText,
  Quote,
  Trash2,
  BookOpen,
  FolderOpen,
  X,
  Check,
  AlertCircle,
  User,
  Calendar,
  Tag,
  MapPin,
  Clock,
  Filter,
} from 'lucide-react';
import { chapterAPI, materialAPI, citationAPI } from '../api';
import StatusBadge from '../components/StatusBadge';
import { cn, formatDate, MaterialTypeLabels, AuthScopeLabels } from '../utils';
import type { Chapter, Material, Citation, ChapterStatus } from '../../shared/types';

interface TreeNode extends Chapter {
  children?: TreeNode[];
}

const CompilerPage: React.FC = () => {
  const [chapters, setChapters] = useState<TreeNode[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<number>>(new Set());
  const [showNewChapterModal, setShowNewChapterModal] = useState(false);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [parentChapterId, setParentChapterId] = useState<number | undefined>(undefined);

  const [editorTitle, setEditorTitle] = useState('');
  const [editorContent, setEditorContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>('all');
  const [selectedText, setSelectedText] = useState('');
  const [showMaterialDetail, setShowMaterialDetail] = useState(false);

  const [citations, setCitations] = useState<Citation[]>([]);
  const [isLoadingCitations, setIsLoadingCitations] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedChapter) {
      fetchCitations(selectedChapter.id);
    }
  }, [selectedChapter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [chaptersRes, materialsRes] = await Promise.all([
        chapterAPI.list({ tree: true }),
        materialAPI.list({ status: 'pending_compile' }),
      ]);
      const chaptersData = chaptersRes.data || chaptersRes || [];
      const materialsData = materialsRes.data || materialsRes || [];
      setChapters(chaptersData);
      setMaterials(materialsData);

      if (chaptersData.length > 0) {
        const firstChapter = findFirstChapter(chaptersData);
        if (firstChapter) {
          setSelectedChapter(firstChapter);
          setEditorTitle(firstChapter.title);
          setEditorContent(firstChapter.content || '');
        }
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const findFirstChapter = (nodes: TreeNode[]): Chapter | null => {
    for (const node of nodes) {
      if (node.children && node.children.length > 0) {
        const found = findFirstChapter(node.children);
        if (found) return found;
      }
      return node;
    }
    return null;
  };

  const fetchCitations = async (chapterId: number) => {
    try {
      setIsLoadingCitations(true);
      const res = await citationAPI.list({ chapterId });
      setCitations(res.data || res || []);
    } catch (error) {
      console.error('Failed to fetch citations:', error);
    } finally {
      setIsLoadingCitations(false);
    }
  };

  const toggleNode = (id: number) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedNodes(newExpanded);
  };

  const selectChapter = (chapter: Chapter) => {
    setSelectedChapter(chapter);
    setEditorTitle(chapter.title);
    setEditorContent(chapter.content || '');
    setSaveSuccess(false);
    if (editorRef.current) {
      editorRef.current.innerHTML = chapter.content || '';
    }
  };

  const handleCreateChapter = async () => {
    if (!newChapterTitle.trim()) return;
    try {
      const res = await chapterAPI.create({
        title: newChapterTitle,
        parentId: parentChapterId,
      });
      setNewChapterTitle('');
      setParentChapterId(undefined);
      setShowNewChapterModal(false);
      fetchData();
    } catch (error) {
      console.error('Failed to create chapter:', error);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedChapter) {
      alert('请先选择一个章节');
      return;
    }

    if (!editorTitle.trim()) {
      alert('请填写章节标题');
      return;
    }

    try {
      setIsSaving(true);
      await chapterAPI.update(selectedChapter.id, {
        title: editorTitle,
        content: editorContent,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      await fetchData();
    } catch (error: any) {
      console.error('Failed to save draft:', error);
      const errorMsg = error?.response?.data?.error || error?.message || '保存失败，请稍后重试';
      alert(errorMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!selectedChapter) {
      alert('请先选择一个章节');
      return;
    }

    if (!editorTitle.trim()) {
      alert('请填写章节标题');
      return;
    }

    if (!editorContent || editorContent === '<br>') {
      alert('请填写章节内容');
      return;
    }

    if (!window.confirm('确定要提交该章节进行审稿吗？提交后将无法继续编辑。')) {
      return;
    }

    try {
      setIsSubmitting(true);
      await chapterAPI.update(selectedChapter.id, {
        title: editorTitle,
        content: editorContent,
      });
      await chapterAPI.submitForReview(selectedChapter.id);
      await fetchData();
      alert('提交审稿成功！');
    } catch (error: any) {
      console.error('Failed to submit for review:', error);
      const errorMsg = error?.response?.data?.error || error?.message || '提交失败，请稍后重试';
      alert(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMaterialSelect = (material: Material) => {
    setSelectedMaterial(material);
    setShowMaterialDetail(true);
    setSelectedText('');
  };

  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim()) {
      setSelectedText(selection.toString().trim());
    }
  };

  const handleExcerpt = async () => {
    if (!selectedChapter || !selectedMaterial || !selectedText) return;

    try {
      if (editorRef.current) {
        editorRef.current.focus();
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const excerptSpan = document.createElement('span');
          excerptSpan.className = 'bg-amber-100 border-l-4 border-[#B23A48] px-2 py-1 rounded inline-block mx-1';
          excerptSpan.innerHTML = `「${selectedText}」<sup class="text-[#B23A48] text-xs font-bold">[${citations.length + 1}]</sup>`;
          range.deleteContents();
          range.insertNode(excerptSpan);
          setEditorContent(editorRef.current.innerHTML);
        }
      }

      const res = await citationAPI.create({
        chapterId: selectedChapter.id,
        materialId: selectedMaterial.id,
        excerpt: selectedText,
      });

      fetchCitations(selectedChapter.id);
      setSelectedText('');
    } catch (error) {
      console.error('Failed to create citation:', error);
    }
  };

  const handleDeleteCitation = async (citationId: number) => {
    if (!selectedChapter) return;
    try {
      await citationAPI.delete(citationId);
      fetchCitations(selectedChapter.id);
    } catch (error) {
      console.error('Failed to delete citation:', error);
    }
  };

  const filteredMaterials = materials.filter((m) => {
    const matchesSearch = m.title.toLowerCase().includes(materialSearch.toLowerCase()) ||
      m.description.toLowerCase().includes(materialSearch.toLowerCase());
    const matchesType = materialTypeFilter === 'all' || m.type === materialTypeFilter;
    return matchesSearch && matchesType;
  });

  const renderTreeNode = (node: TreeNode, level: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isSelected = selectedChapter?.id === node.id;

    return (
      <div key={node.id}>
        <div
          className={cn(
            'flex items-center px-3 py-2 cursor-pointer rounded-lg transition-all group',
            isSelected
              ? 'bg-[#B23A48]/10 border-l-4 border-[#B23A48]'
              : 'hover:bg-[#FBF5E6] border-l-4 border-transparent'
          )}
          style={{ paddingLeft: `${level * 16 + 12}px` }}
        >
          {hasChildren ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleNode(node.id);
              }}
              className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-[#B23A48] mr-1"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          ) : (
            <span className="w-5 mr-1" />
          )}
          <div
            className="flex-1 flex items-center justify-between min-w-0"
            onClick={() => selectChapter(node)}
          >
            <div className="flex items-center space-x-2 min-w-0">
              {hasChildren ? (
                <FolderOpen className="w-4 h-4 text-amber-600 flex-shrink-0" />
              ) : (
                <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
              )}
              <span className={cn(
                'text-sm truncate',
                isSelected ? 'text-[#B23A48] font-medium' : 'text-[#2C1810]'
              )}>
                {node.title}
              </span>
            </div>
            <StatusBadge status={node.status as ChapterStatus} type="chapter" className="flex-shrink-0 ml-2" />
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setParentChapterId(node.id);
              setShowNewChapterModal(true);
            }}
            className="ml-2 opacity-0 group-hover:opacity-100 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-[#B23A48] hover:bg-[#B23A48]/10 rounded transition-all"
            title="添加子章节"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#B23A48] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-white to-[#FBF5E6] rounded-xl p-4 border border-[#D4C5A9] shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-[#B23A48] flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#2C1810]">编纂工作台</h1>
              <p className="text-sm text-gray-500">管理章节结构，引用资料，完成志书编纂</p>
            </div>
          </div>
          <button
            onClick={() => {
              setParentChapterId(undefined);
              setShowNewChapterModal(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-[#B23A48] text-white rounded-lg hover:bg-[#8B2500] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>新建章节</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4" style={{ height: 'calc(100vh - 280px)' }}>
        <div className="col-span-3 bg-white rounded-xl border border-[#D4C5A9] shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#D4C5A9] bg-[#FBF5E6]">
            <h2 className="font-semibold text-[#2C1810] flex items-center">
              <FolderOpen className="w-4 h-4 mr-2 text-[#B23A48]" />
              章节结构
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {chapters.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FolderOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">暂无章节</p>
                <button
                  onClick={() => setShowNewChapterModal(true)}
                  className="mt-2 text-sm text-[#B23A48] hover:underline"
                >
                  创建第一个章节
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                {chapters.map((chapter) => renderTreeNode(chapter))}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-5 flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-[#D4C5A9] shadow-sm flex-1 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[#D4C5A9] bg-[#FBF5E6] flex items-center justify-between">
              <h2 className="font-semibold text-[#2C1810] flex items-center">
                <FileText className="w-4 h-4 mr-2 text-[#B23A48]" />
                章节编辑
              </h2>
              <div className="flex items-center space-x-2">
                {saveSuccess && (
                  <span className="flex items-center text-green-600 text-sm">
                    <Check className="w-4 h-4 mr-1" />
                    已保存
                  </span>
                )}
                <button
                  onClick={handleSaveDraft}
                  disabled={!selectedChapter || isSaving}
                  className={cn(
                    'flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm transition-colors',
                    !selectedChapter || isSaving
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-[#FBF5E6] text-[#B23A48] hover:bg-[#B23A48] hover:text-white'
                  )}
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? '保存中...' : '保存草稿'}</span>
                </button>
                <button
                  onClick={handleSubmitForReview}
                  disabled={!selectedChapter || isSubmitting || selectedChapter.status === 'pending_review'}
                  className={cn(
                    'flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm transition-colors',
                    !selectedChapter || isSubmitting || selectedChapter.status === 'pending_review'
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-[#B23A48] text-white hover:bg-[#8B2500]'
                  )}
                >
                  <Send className="w-4 h-4" />
                  <span>{isSubmitting ? '提交中...' : '提交审稿'}</span>
                </button>
              </div>
            </div>

            {selectedChapter ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="px-4 py-3 border-b border-[#F0E6D3]">
                  <input
                    type="text"
                    value={editorTitle}
                    onChange={(e) => setEditorTitle(e.target.value)}
                    placeholder="请输入章节标题"
                    className="w-full text-xl font-bold text-[#2C1810] placeholder-gray-400 outline-none bg-transparent"
                  />
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                    <span className="flex items-center">
                      <User className="w-3.5 h-3.5 mr-1" />
                      {selectedChapter.compiler?.name || '未指定'}
                    </span>
                    <span className="flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-1" />
                      {formatDate(selectedChapter.updatedAt)}
                    </span>
                    <StatusBadge status={selectedChapter.status as ChapterStatus} type="chapter" />
                  </div>
                </div>

                <div
                  ref={editorRef}
                  contentEditable
                  className="flex-1 p-4 outline-none overflow-y-auto text-[#2C1810] leading-relaxed"
                  onInput={(e) => setEditorContent(e.currentTarget.innerHTML)}
                  onBlur={(e) => setEditorContent(e.currentTarget.innerHTML)}
                  style={{ minHeight: '200px' }}
                />
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500">
                <div className="text-center">
                  <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p>请从左侧选择一个章节开始编辑</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-[#D4C5A9] shadow-sm overflow-hidden" style={{ height: '200px' }}>
            <div className="px-4 py-3 border-b border-[#D4C5A9] bg-[#FBF5E6] flex items-center justify-between">
              <h2 className="font-semibold text-[#2C1810] flex items-center">
                <Quote className="w-4 h-4 mr-2 text-[#B23A48]" />
                本章引用资料 ({citations.length})
              </h2>
            </div>
            <div className="overflow-y-auto" style={{ height: 'calc(100% - 52px)' }}>
              {isLoadingCitations ? (
                <div className="flex items-center justify-center py-4">
                  <div className="w-5 h-5 border-2 border-[#B23A48] border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : citations.length === 0 ? (
                <div className="text-center py-6 text-gray-500">
                  <Quote className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">暂无引用资料</p>
                  <p className="text-xs text-gray-400 mt-1">从右侧资料面板选择文字并点击"摘录"添加引用</p>
                </div>
              ) : (
                <div className="divide-y divide-[#F0E6D3]">
                  {citations.map((citation, index) => (
                    <div key={citation.id} className="px-4 py-3 hover:bg-[#FBF5E6] transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="w-5 h-5 rounded-full bg-[#B23A48] text-white text-xs flex items-center justify-center font-bold flex-shrink-0">
                              {index + 1}
                            </span>
                            <span className="font-medium text-[#2C1810] text-sm truncate">
                              {citation.material?.title || '未知资料'}
                            </span>
                            <span className={cn(
                              'text-xs px-2 py-0.5 rounded-full',
                              citation.material?.authScope === 'full' ? 'bg-green-100 text-green-700' :
                              citation.material?.authScope === 'internal' ? 'bg-blue-100 text-blue-700' :
                              'bg-orange-100 text-orange-700'
                            )}>
                              {AuthScopeLabels[citation.material?.authScope || 'limited']}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600 ml-7 line-clamp-2 italic">
                            「{citation.excerpt}」
                          </p>
                          <p className="text-xs text-gray-400 ml-7 mt-1">
                            来源：{citation.material?.source || '未注明'}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteCitation(citation.id)}
                          className="ml-2 w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                          title="删除引用"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-span-4 bg-white rounded-xl border border-[#D4C5A9] shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[#D4C5A9] bg-[#FBF5E6]">
            <h2 className="font-semibold text-[#2C1810] flex items-center justify-between">
              <span className="flex items-center">
                <BookOpen className="w-4 h-4 mr-2 text-[#B23A48]" />
                资料摘录
              </span>
              <span className="text-xs font-normal text-gray-500">
                待编纂 {materials.length} 条
              </span>
            </h2>
          </div>

          <div className="px-4 py-3 border-b border-[#F0E6D3] space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                placeholder="搜索资料..."
                className="w-full pl-9 pr-3 py-2 bg-[#FBF5E6] border border-[#D4C5A9] rounded-lg text-sm outline-none focus:border-[#B23A48] transition-colors"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <select
                value={materialTypeFilter}
                onChange={(e) => setMaterialTypeFilter(e.target.value)}
                className="flex-1 bg-[#FBF5E6] border border-[#D4C5A9] rounded-lg text-sm px-2 py-1.5 outline-none focus:border-[#B23A48]"
              >
                <option value="all">全部类型</option>
                <option value="photo">老照片</option>
                <option value="oral">口述文本</option>
                <option value="genealogy">族谱摘录</option>
                <option value="placename">地名变迁</option>
                <option value="other">其他</option>
              </select>
            </div>
          </div>

          {selectedText && (
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-sm">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span className="text-amber-700">已选中 {selectedText.length} 字</span>
                </div>
                <button
                  onClick={handleExcerpt}
                  disabled={!selectedChapter}
                  className={cn(
                    'flex items-center space-x-1 px-3 py-1 rounded text-sm transition-colors',
                    !selectedChapter
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-[#B23A48] text-white hover:bg-[#8B2500]'
                  )}
                >
                  <Quote className="w-3.5 h-3.5" />
                  <span>摘录到编辑器</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {filteredMaterials.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">暂无匹配的资料</p>
              </div>
            ) : (
              <div className="divide-y divide-[#F0E6D3]">
                {filteredMaterials.map((material) => (
                  <div
                    key={material.id}
                    className={cn(
                      'px-4 py-3 cursor-pointer transition-colors',
                      selectedMaterial?.id === material.id
                        ? 'bg-[#B23A48]/5 border-l-4 border-[#B23A48]'
                        : 'hover:bg-[#FBF5E6] border-l-4 border-transparent'
                    )}
                    onClick={() => handleMaterialSelect(material)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-[#2C1810] text-sm truncate">
                          {material.title}
                        </h3>
                        <div className="flex items-center space-x-3 mt-1 text-xs text-gray-500">
                          <span className="flex items-center">
                            <Tag className="w-3 h-3 mr-1" />
                            {MaterialTypeLabels[material.type]}
                          </span>
                          <span className="flex items-center">
                            <MapPin className="w-3 h-3 mr-1" />
                            {material.location}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                          {material.description}
                        </p>
                      </div>
                      <span className={cn(
                        'text-xs px-2 py-0.5 rounded-full ml-2 flex-shrink-0',
                        material.authScope === 'full' ? 'bg-green-100 text-green-700' :
                        material.authScope === 'internal' ? 'bg-blue-100 text-blue-700' :
                        'bg-orange-100 text-orange-700'
                      )}>
                        {AuthScopeLabels[material.authScope]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showNewChapterModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#D4C5A9] bg-[#FBF5E6] flex items-center justify-between">
              <h3 className="font-semibold text-[#2C1810]">
                {parentChapterId ? '新建子章节' : '新建章节'}
              </h3>
              <button
                onClick={() => {
                  setShowNewChapterModal(false);
                  setNewChapterTitle('');
                  setParentChapterId(undefined);
                }}
                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-[#B23A48] hover:bg-[#B23A48]/10 rounded transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-[#2C1810] mb-2">
                章节标题
              </label>
              <input
                type="text"
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="请输入章节标题"
                className="w-full px-4 py-2 border border-[#D4C5A9] rounded-lg outline-none focus:border-[#B23A48] transition-colors"
                autoFocus
              />
              {parentChapterId && (
                <p className="mt-2 text-xs text-gray-500">
                  将作为「{chapters.find(c => c.id === parentChapterId)?.title || '未知章节'}」的子章节
                </p>
              )}
            </div>
            <div className="px-6 py-4 border-t border-[#D4C5A9] bg-[#FBF5E6] flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowNewChapterModal(false);
                  setNewChapterTitle('');
                  setParentChapterId(undefined);
                }}
                className="px-4 py-2 border border-[#D4C5A9] text-gray-600 rounded-lg hover:bg-white transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreateChapter}
                disabled={!newChapterTitle.trim()}
                className={cn(
                  'px-4 py-2 rounded-lg transition-colors',
                  !newChapterTitle.trim()
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-[#B23A48] text-white hover:bg-[#8B2500]'
                )}
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}

      {showMaterialDetail && selectedMaterial && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#D4C5A9] bg-[#FBF5E6] flex items-center justify-between">
              <h3 className="font-semibold text-[#2C1810]">资料详情</h3>
              <button
                onClick={() => {
                  setShowMaterialDetail(false);
                  setSelectedMaterial(null);
                  setSelectedText('');
                }}
                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-[#B23A48] hover:bg-[#B23A48]/10 rounded transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <h2 className="text-xl font-bold text-[#2C1810] mb-4">{selectedMaterial.title}</h2>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-3 py-1 bg-[#FBF5E6] text-[#B23A48] rounded-full text-sm">
                  {MaterialTypeLabels[selectedMaterial.type]}
                </span>
                <span className={cn(
                  'px-3 py-1 rounded-full text-sm',
                  selectedMaterial.authScope === 'full' ? 'bg-green-100 text-green-700' :
                  selectedMaterial.authScope === 'internal' ? 'bg-blue-100 text-blue-700' :
                  'bg-orange-100 text-orange-700'
                )}>
                  {AuthScopeLabels[selectedMaterial.authScope]}
                </span>
                <StatusBadge status={selectedMaterial.status} type="material" />
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
                <div className="flex items-center text-gray-600">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                  <span>地点：{selectedMaterial.location}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                  <span>年代：{selectedMaterial.era}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <User className="w-4 h-4 mr-2 text-gray-400" />
                  <span>投稿人：{selectedMaterial.contributor?.name || '未知'}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Clock className="w-4 h-4 mr-2 text-gray-400" />
                  <span>来源：{selectedMaterial.source}</span>
                </div>
              </div>

              <div className="mb-4">
                <h4 className="font-medium text-[#2C1810] mb-2">资料描述</h4>
                <p className="text-gray-600 leading-relaxed">{selectedMaterial.description}</p>
              </div>

              <div className="mb-4">
                <h4 className="font-medium text-[#2C1810] mb-2">资料内容（可选中文字进行摘录）</h4>
                <div
                  className="p-4 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9] text-gray-700 leading-relaxed select-text"
                  onMouseUp={handleTextSelection}
                >
                  {selectedMaterial.description}
                  {selectedMaterial.description && selectedMaterial.description.length > 0 && (
                    <p className="mt-4 text-gray-500 italic">
                      （注：实际项目中此处应展示资料的完整内容，包括口述文本、族谱摘录等。用户可选中任意文字后点击"摘录"按钮将其插入到编辑器中。）
                    </p>
                  )}
                </div>
              </div>

              {selectedMaterial.attachments && selectedMaterial.attachments.length > 0 && (
                <div>
                  <h4 className="font-medium text-[#2C1810] mb-2">附件</h4>
                  <div className="space-y-2">
                    {selectedMaterial.attachments.map((att) => (
                      <div key={att.id} className="flex items-center p-3 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
                        <FileText className="w-5 h-5 text-[#B23A48] mr-3" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#2C1810] truncate">{att.originalName}</p>
                          <p className="text-xs text-gray-500">{(att.size / 1024).toFixed(1)} KB</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-[#D4C5A9] bg-[#FBF5E6] flex justify-between">
              {selectedText && (
                <div className="flex items-center space-x-2 text-sm text-amber-700">
                  <AlertCircle className="w-4 h-4" />
                  <span>已选中 {selectedText.length} 字</span>
                </div>
              )}
              <div className="flex space-x-3 ml-auto">
                <button
                  onClick={() => {
                    setShowMaterialDetail(false);
                    setSelectedMaterial(null);
                    setSelectedText('');
                  }}
                  className="px-4 py-2 border border-[#D4C5A9] text-gray-600 rounded-lg hover:bg-white transition-colors"
                >
                  关闭
                </button>
                <button
                  onClick={handleExcerpt}
                  disabled={!selectedText || !selectedChapter}
                  className={cn(
                    'flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors',
                    !selectedText || !selectedChapter
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-[#B23A48] text-white hover:bg-[#8B2500]'
                  )}
                >
                  <Quote className="w-4 h-4" />
                  <span>摘录到编辑器</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompilerPage;

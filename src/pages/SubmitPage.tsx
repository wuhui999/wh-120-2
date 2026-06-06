import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Upload,
  X,
  FileText,
  Image,
  MapPin,
  Calendar,
  Tag,
  User,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  Send,
  History,
  FileCheck,
  Clock,
  ChevronRight,
  Plus,
  List,
} from 'lucide-react';
import { materialAPI, materialStatusHistoryAPI } from '../api';
import { useAppStore } from '../store';
import { formatDateOnly, formatDateTime, cn, MaterialTypeLabels } from '../utils';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';
import type { MaterialType, AuthScope, Material, MaterialStatusHistory } from '../../shared/types';

interface FormFields {
  title: string;
  type: string;
  era: string;
  location: string;
  town: string;
  tags: string;
  source: string;
  description: string;
  authAgreed: boolean;
  authScope: AuthScope;
}

interface FormErrors {
  title?: string;
  type?: string;
  source?: string;
  description?: string;
  authAgreed?: string;
}

type TabType = 'form' | 'my-submissions';

const typeOptions = [
  { value: 'photo', label: '老照片' },
  { value: 'oral', label: '口述文本' },
  { value: 'genealogy', label: '族谱摘录' },
  { value: 'placename', label: '地名变迁' },
  { value: 'literature', label: '文献资料' },
  { value: 'other', label: '其他' },
];

const SubmitPage: React.FC = () => {
  const { user } = useAppStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<TabType>('form');
  const [formData, setFormData] = useState<FormFields>({
    title: '',
    type: '',
    era: '',
    location: '',
    town: '',
    tags: '',
    source: '',
    description: '',
    authAgreed: false,
    authScope: 'full',
  });

  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [myMaterials, setMyMaterials] = useState<Material[]>([]);
  const [myMaterialsLoading, setMyMaterialsLoading] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [statusHistory, setStatusHistory] = useState<MaterialStatusHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchMyMaterials = useCallback(async () => {
    if (!user) return;
    setMyMaterialsLoading(true);
    try {
      const response = await materialAPI.list({ contributorId: user.id });
      const data = response.data || response || [];
      setMyMaterials(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('获取我的投稿失败:', error);
      setMyMaterials([]);
    } finally {
      setMyMaterialsLoading(false);
    }
  }, [user]);

  const fetchStatusHistory = async (materialId: number) => {
    setHistoryLoading(true);
    try {
      const history = await materialStatusHistoryAPI.getByMaterialId(materialId);
      setStatusHistory(history);
    } catch (error) {
      console.error('获取状态历史失败:', error);
      setStatusHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'my-submissions') {
      fetchMyMaterials();
    }
  }, [activeTab, fetchMyMaterials]);

  useEffect(() => {
    if (selectedMaterial) {
      fetchStatusHistory(selectedMaterial.id);
    }
  }, [selectedMaterial]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = '请输入资料标题';
    }

    if (!formData.type) {
      newErrors.type = '请选择资料类型';
    }

    if (!formData.source.trim()) {
      newErrors.source = '请填写资料来源';
    }

    if (!formData.description.trim()) {
      newErrors.description = '请填写资料内容';
    }

    if (!formData.authAgreed) {
      newErrors.authAgreed = '请同意授权声明';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const validFiles = selectedFiles.filter((file) => {
      const validTypes = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
      ];
      return validTypes.includes(file.type) || file.name.match(/\.(jpg|jpeg|png|gif|webp|pdf|doc|docx|txt)$/i);
    });

    if (validFiles.length !== selectedFiles.length) {
      alert('部分文件格式不支持，仅支持图片和文档文件');
    }

    setFiles((prev) => [...prev, ...validFiles]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className="w-5 h-5 text-[#B23A48]" />;
    }
    return <FileText className="w-5 h-5 text-[#8B2500]" />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const mapTypeToMaterialType = (type: string): MaterialType => {
    if (type === 'literature') return 'other';
    return type as MaterialType;
  };

  const buildFormData = (status: 'draft' | 'pending_review'): FormData => {
    const data = new FormData();

    data.append('title', formData.title.trim());
    data.append('type', mapTypeToMaterialType(formData.type));
    data.append('era', formData.era.trim());
    data.append('location', formData.location.trim());
    data.append('town', formData.town.trim());
    data.append('source', formData.source.trim());
    data.append('description', formData.description.trim());
    data.append('tags', formData.tags);
    data.append('authScope', formData.authScope);
    data.append('status', status);

    files.forEach((file) => {
      data.append('attachments', file);
    });

    return data;
  };

  const resetForm = () => {
    setFormData({
      title: '',
      type: '',
      era: '',
      location: '',
      town: '',
      tags: '',
      source: '',
      description: '',
      authAgreed: false,
      authScope: 'full',
    });
    setFiles([]);
    setErrors({});
  };

  const handleSubmit = async (saveAsDraft: boolean = false) => {
    if (!validateForm() && !saveAsDraft) {
      return;
    }

    if (saveAsDraft && !formData.title.trim()) {
      setErrors({ title: '保存草稿至少需要填写标题' });
      return;
    }

    setLoading(true);
    try {
      const status = saveAsDraft ? 'draft' : 'pending_review';
      const data = buildFormData(status);

      await materialAPI.create(data);

      if (saveAsDraft) {
        alert('草稿保存成功');
        resetForm();
      } else {
        setSubmitSuccess(true);
        setTimeout(() => {
          setSubmitSuccess(false);
          resetForm();
          setActiveTab('my-submissions');
        }, 2000);
      }
    } catch (err: any) {
      console.error('提交失败:', err);
      const errorMsg = err?.response?.data?.error || err?.message || '提交失败，请稍后重试';
      alert(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (material: Material) => {
    setSelectedMaterial(material);
  };

  const handleCloseDetail = () => {
    setSelectedMaterial(null);
    setStatusHistory([]);
  };

  const handleResubmit = async (material: Material) => {
    if (material.status !== 'rejected' && material.status !== 'draft') {
      alert('只有草稿或已退回的资料可以重新提交');
      return;
    }
    try {
      await materialAPI.updateStatus(material.id, 'pending_review', '重新提交审核');
      await fetchMyMaterials();
      alert('已重新提交审核');
    } catch (error) {
      console.error('重新提交失败:', error);
      alert('重新提交失败，请稍后重试');
    }
  };

  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-[#F5F0E6] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-md">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-[#8B2500] mb-3">提交成功</h2>
          <p className="text-gray-600 mb-6">感谢您的投稿！您的资料已进入审核流程，我们将尽快处理。</p>
          <p className="text-sm text-gray-500">即将跳转到我的投稿页面...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F0E6] py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-[#8B2500] to-[#B23A48] px-8 py-6">
            <div className="flex items-center space-x-3">
              <div className="inline-flex items-center justify-center w-12 h-12 bg-white/20 rounded-full">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-wider">资料投稿</h1>
                <p className="text-amber-100 text-sm">传承历史文化，共建地方志资料库</p>
              </div>
            </div>
          </div>

          <div className="border-b border-[#D4C5A9]">
            <div className="flex">
              <button
                onClick={() => setActiveTab('form')}
                className={cn(
                  'flex-1 px-6 py-4 text-center font-medium transition-colors flex items-center justify-center space-x-2',
                  activeTab === 'form'
                    ? 'text-[#B23A48] border-b-2 border-[#B23A48] bg-[#FBF5E6]'
                    : 'text-gray-600 hover:text-[#B23A48] hover:bg-[#FBF5E6]/50'
                )}
              >
                <Plus className="w-4 h-4" />
                <span>提交新资料</span>
              </button>
              <button
                onClick={() => setActiveTab('my-submissions')}
                className={cn(
                  'flex-1 px-6 py-4 text-center font-medium transition-colors flex items-center justify-center space-x-2',
                  activeTab === 'my-submissions'
                    ? 'text-[#B23A48] border-b-2 border-[#B23A48] bg-[#FBF5E6]'
                    : 'text-gray-600 hover:text-[#B23A48] hover:bg-[#FBF5E6]/50'
                )}
              >
                <List className="w-4 h-4" />
                <span>我的投稿</span>
                {myMaterials.length > 0 && (
                  <span className="bg-[#B23A48] text-white text-xs px-2 py-0.5 rounded-full">
                    {myMaterials.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {activeTab === 'form' ? (
            <div className="px-8 py-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      资料标题 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6] ${
                        errors.title ? 'border-red-500' : 'border-[#D4C5A9]'
                      }`}
                      placeholder="请输入资料标题"
                    />
                    {errors.title && (
                      <p className="mt-1 text-sm text-red-500 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors.title}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      资料类型 <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        name="type"
                        value={formData.type}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6] appearance-none cursor-pointer ${
                          errors.type ? 'border-red-500' : 'border-[#D4C5A9]'
                        }`}
                      >
                        <option value="">请选择资料类型</option>
                        {typeOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                    {errors.type && (
                      <p className="mt-1 text-sm text-red-500 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors.type}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      年代
                    </label>
                    <input
                      type="text"
                      name="era"
                      value={formData.era}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6]"
                      placeholder="如：1950年代、清朝乾隆年间"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      地点（省市区县）
                    </label>
                    <input
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6]"
                      placeholder="如：浙江省杭州市西湖区"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      乡镇/街道
                    </label>
                    <input
                      type="text"
                      name="town"
                      value={formData.town}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6]"
                      placeholder="如：灵隐街道"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Tag className="w-4 h-4 inline mr-1" />
                      主题标签
                    </label>
                    <input
                      type="text"
                      name="tags"
                      value={formData.tags}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6]"
                      placeholder="多个标签用逗号分隔，如：建筑,民俗,历史"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <User className="w-4 h-4 inline mr-1" />
                      资料来源 <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="source"
                      value={formData.source}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6] ${
                        errors.source ? 'border-red-500' : 'border-[#D4C5A9]'
                      }`}
                      placeholder="如：家族收藏、本人回忆、XX档案馆等"
                    />
                    {errors.source && (
                      <p className="mt-1 text-sm text-red-500 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors.source}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <FileText className="w-4 h-4 inline mr-1" />
                      资料内容 <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={8}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none transition-all bg-[#FBF5E6] resize-none ${
                        errors.description ? 'border-red-500' : 'border-[#D4C5A9]'
                      }`}
                      placeholder="请详细描述资料内容，包括背景、故事、相关人物等信息..."
                    />
                    {errors.description && (
                      <p className="mt-1 text-sm text-red-500 flex items-center">
                        <AlertCircle className="w-4 h-4 mr-1" />
                        {errors.description}
                      </p>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Upload className="w-4 h-4 inline mr-1" />
                      附件上传
                    </label>
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-[#D4C5A9] rounded-lg p-8 text-center cursor-pointer hover:border-[#B23A48] hover:bg-[#FBF5E6] transition-all"
                    >
                      <Upload className="w-10 h-10 text-[#D4C5A9] mx-auto mb-3" />
                      <p className="text-gray-600 mb-1">点击或拖拽文件到此处上传</p>
                      <p className="text-sm text-gray-400">支持 JPG、PNG、PDF、DOC、DOCX、TXT 格式，多文件上传</p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      onChange={handleFileSelect}
                      className="hidden"
                      accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.txt,image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    />

                    {files.length > 0 && (
                      <div className="mt-4 space-y-2">
                        {files.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-[#FBF5E6] border border-[#D4C5A9] rounded-lg px-4 py-3"
                          >
                            <div className="flex items-center space-x-3">
                              {getFileIcon(file)}
                              <div>
                                <p className="text-sm font-medium text-gray-700">{file.name}</p>
                                <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFile(index)}
                              className="text-gray-400 hover:text-red-500 transition-colors p-1"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">授权范围</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: 'full', label: '完全授权', desc: '可用于编纂、出版、展示' },
                        { value: 'internal', label: '内部使用', desc: '仅限地方志编纂使用' },
                        { value: 'limited', label: '受限使用', desc: '需征得同意后方可使用' },
                      ].map((scope) => (
                        <label
                          key={scope.value}
                          className={`cursor-pointer border rounded-lg p-4 transition-all ${
                            formData.authScope === scope.value
                              ? 'border-[#B23A48] bg-[#FBF5E6]'
                              : 'border-[#D4C5A9] hover:border-[#B23A48]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="authScope"
                            value={scope.value}
                            checked={formData.authScope === scope.value}
                            onChange={handleInputChange}
                            className="hidden"
                          />
                          <p className="font-medium text-gray-800 mb-1">{scope.label}</p>
                          <p className="text-xs text-gray-500">{scope.desc}</p>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <div
                      className={`border rounded-lg p-4 bg-[#FBF5E6] ${
                        errors.authAgreed ? 'border-red-500' : 'border-[#D4C5A9]'
                      }`}
                    >
                      <label className="flex items-start space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          name="authAgreed"
                          checked={formData.authAgreed}
                          onChange={handleInputChange}
                          className="mt-1 w-5 h-5 text-[#B23A48] border-[#D4C5A9] rounded focus:ring-[#B23A48]"
                        />
                        <div>
                          <p className="font-medium text-gray-800 mb-1">授权声明 <span className="text-red-500">*</span></p>
                          <p className="text-sm text-gray-600 leading-relaxed">
                            本人确认所提交的资料为本人合法所有或已获得合法授权，不侵犯任何第三方的知识产权、隐私权或其他合法权益。
                            本人同意将该资料提交给地方志编纂委员会，并按照所选授权范围使用。如有虚假或侵权，本人愿意承担相应法律责任。
                          </p>
                        </div>
                      </label>
                      {errors.authAgreed && (
                        <p className="mt-2 text-sm text-red-500 flex items-center ml-8">
                          <AlertCircle className="w-4 h-4 mr-1" />
                          {errors.authAgreed}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => handleSubmit(true)}
                    disabled={loading}
                    className="px-6 py-3 border border-[#D4C5A9] rounded-lg text-[#8B2500] font-medium hover:bg-[#F5F0E6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    <Save className="w-5 h-5" />
                    <span>保存草稿</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmit(false)}
                    disabled={loading}
                    className="px-8 py-3 bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>提交中...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        <span>提交审核</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-8 py-6">
              {myMaterialsLoading ? (
                <div className="flex justify-center items-center py-16">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
                </div>
              ) : myMaterials.length === 0 ? (
                <div className="text-center py-16">
                  <FileCheck className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium text-gray-700 mb-2">暂无投稿记录</h3>
                  <p className="text-gray-500 mb-6">您还没有提交过任何资料，点击下方按钮开始投稿</p>
                  <button
                    onClick={() => setActiveTab('form')}
                    className="px-6 py-2 bg-[#B23A48] text-white rounded-lg hover:bg-[#8B2500] transition-colors"
                  >
                    提交新资料
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-[#2C1810]">
                      共 {myMaterials.length} 条投稿记录
                    </h3>
                  </div>
                  <div className="divide-y divide-[#F0E6D3]">
                    {myMaterials.map((material) => (
                      <div
                        key={material.id}
                        className="py-4 hover:bg-[#FBF5E6] transition-colors rounded-lg px-4 -mx-4 cursor-pointer"
                        onClick={() => handleViewDetail(material)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3 mb-2">
                              <h4 className="font-medium text-[#2C1810] truncate">{material.title}</h4>
                              <StatusBadge status={material.status} />
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <span className="flex items-center">
                                <FileText className="w-3.5 h-3.5 mr-1 text-[#B23A48]" />
                                {MaterialTypeLabels[material.type] || material.type}
                              </span>
                              <span className="flex items-center">
                                <Calendar className="w-3.5 h-3.5 mr-1 text-[#B23A48]" />
                                {formatDateOnly(material.createdAt)}
                              </span>
                              <span className="flex items-center">
                                <Clock className="w-3.5 h-3.5 mr-1 text-[#B23A48]" />
                                更新于 {formatDateTime(material.updatedAt)}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0 ml-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-gray-500 text-sm mt-6">
          © 2024 地方志编纂委员会 版权所有
        </p>
      </div>

      {selectedMaterial && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">投稿详情</h3>
                <p className="text-amber-100 text-sm mt-1">{selectedMaterial.title}</p>
              </div>
              <button
                onClick={handleCloseDetail}
                className="p-1 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-[#2C1810]">
                    {selectedMaterial.title}
                  </h2>
                  <StatusBadge status={selectedMaterial.status} />
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-1.5">
                    <FileText className="w-4 h-4 text-[#B23A48]" />
                    <span>{MaterialTypeLabels[selectedMaterial.type] || selectedMaterial.type}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <MapPin className="w-4 h-4 text-[#B23A48]" />
                    <span>{selectedMaterial.location}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Calendar className="w-4 h-4 text-[#B23A48]" />
                    <span>{selectedMaterial.era}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <User className="w-4 h-4 text-[#B23A48]" />
                    <span>来源: {selectedMaterial.source}</span>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
                  资料描述
                </h4>
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {selectedMaterial.description}
                </p>
              </div>

              <div className="mb-6">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#D4C5A9]">
                  <h4 className="text-lg font-semibold text-[#2C1810] flex items-center">
                    <History className="w-5 h-5 mr-2 text-[#B23A48]" />
                    状态流转时间线
                  </h4>
                </div>
                <StatusTimeline history={statusHistory} loading={historyLoading} />
              </div>

              <div className="text-sm text-gray-500 pt-4 border-t border-gray-200">
                <div className="flex flex-wrap gap-6">
                  <div className="flex items-center space-x-1.5">
                    <History className="w-4 h-4" />
                    <span>创建时间: {formatDateTime(selectedMaterial.createdAt)}</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Clock className="w-4 h-4" />
                    <span>更新时间: {formatDateTime(selectedMaterial.updatedAt)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#D4C5A9] px-6 py-4 bg-gray-50 flex items-center justify-end space-x-3">
              {(selectedMaterial.status === 'rejected' || selectedMaterial.status === 'draft') && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleResubmit(selectedMaterial);
                  }}
                  className="flex items-center space-x-1.5 px-4 py-2 bg-[#B23A48] text-white rounded-md hover:bg-[#8B2500] transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>重新提交</span>
                </button>
              )}
              <button
                onClick={handleCloseDetail}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubmitPage;

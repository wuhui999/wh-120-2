import React, { useState, useEffect, useCallback } from 'react';
import {
  History,
  ChevronDown,
  ChevronRight,
  GitCompare,
  X,
  User,
  Calendar,
  Clock,
  FileText,
  MessageSquare,
  CheckCircle,
  XCircle,
  AlertCircle,
  Minus,
} from 'lucide-react';
import { versionAPI, chapterAPI } from '../api';
import { cn, formatDate, formatDateOnly, ChapterStatusLabels, ReviewStatusLabels } from '../utils';
import StatusBadge from '../components/StatusBadge';
import Empty from '../components/Empty';
import type { Chapter, VersionSnapshot, ReviewRecord, Annotation } from '../../shared/types';

interface DiffSegment {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
}

interface VersionDiff {
  titleDiff?: DiffSegment[];
  contentDiff: DiffSegment[];
  oldVersion: VersionSnapshot;
  newVersion: VersionSnapshot;
}

const VersionsPage: React.FC = () => {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<number | null>(null);
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<VersionSnapshot | null>(null);
  const [versionDiff, setVersionDiff] = useState<VersionDiff | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);

  useEffect(() => {
    fetchChapters();
  }, []);

  const fetchChapters = async () => {
    try {
      const response = await chapterAPI.list({ tree: false });
      setChapters(response.data || response || []);
    } catch (error) {
      console.error('获取章节列表失败:', error);
    }
  };

  const fetchVersions = useCallback(async (chapterId: number) => {
    setLoading(true);
    try {
      const response = await versionAPI.list(chapterId);
      setVersions(response.data || response || []);
      setSelectedVersionId(null);
      setSelectedVersion(null);
      setCompareIds([]);
      setVersionDiff(null);
    } catch (error) {
      console.error('获取版本列表失败:', error);
      setVersions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedChapterId) {
      fetchVersions(selectedChapterId);
    }
  }, [selectedChapterId, fetchVersions]);

  const handleChapterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setSelectedChapterId(value ? parseInt(value) : null);
  };

  const handleVersionClick = async (version: VersionSnapshot) => {
    setSelectedVersionId(version.id);
    setDetailLoading(true);
    try {
      const response = await versionAPI.get(version.id);
      setSelectedVersion(response.data || response);
    } catch (error) {
      console.error('获取版本详情失败:', error);
      setSelectedVersion(version);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCompareCheck = (versionId: number) => {
    setCompareIds((prev) => {
      if (prev.includes(versionId)) {
        return prev.filter((id) => id !== versionId);
      }
      if (prev.length >= 2) {
        return [prev[1], versionId];
      }
      return [...prev, versionId];
    });
  };

  useEffect(() => {
    const compareVersions = async () => {
      if (compareIds.length === 2) {
        setCompareLoading(true);
        try {
          const sortedIds = [...compareIds].sort((a, b) => a - b);
          const response = await versionAPI.compare(sortedIds[0], sortedIds[1]);
          setVersionDiff(response.data || response);
        } catch (error) {
          console.error('版本对比失败:', error);
        } finally {
          setCompareLoading(false);
        }
      } else {
        setVersionDiff(null);
      }
    };
    compareVersions();
  }, [compareIds]);

  const clearCompare = () => {
    setCompareIds([]);
    setVersionDiff(null);
  };

  const getVersionStatus = (version: VersionSnapshot): string => {
    if (version.review?.status) {
      return version.review.status;
    }
    return 'pending';
  };

  const renderDiffContent = (segments: DiffSegment[]) => {
    return segments.map((segment, index) => {
      if (segment.type === 'added') {
        return (
          <span key={index} className="bg-green-100 text-green-800 px-0.5 rounded">
            {segment.content}
          </span>
        );
      }
      if (segment.type === 'removed') {
        return (
          <span key={index} className="bg-red-100 text-red-800 line-through px-0.5 rounded">
            {segment.content}
          </span>
        );
      }
      return <span key={index}>{segment.content}</span>;
    });
  };

  const renderDiffLegend = () => (
    <div className="flex items-center space-x-4 text-sm mb-4 p-3 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
      <div className="flex items-center space-x-2">
        <span className="w-4 h-4 bg-green-100 border border-green-300 rounded"></span>
        <span className="text-gray-700">新增内容</span>
      </div>
      <div className="flex items-center space-x-2">
        <span className="w-4 h-4 bg-red-100 border border-red-300 rounded"></span>
        <span className="text-gray-700">删除内容</span>
      </div>
    </div>
  );

  const parseAnnotations = (annotations: Annotation[] | string | undefined): Annotation[] => {
    if (!annotations) return [];
    if (typeof annotations === 'string') {
      try {
        return JSON.parse(annotations);
      } catch {
        return [];
      }
    }
    return annotations;
  };

  const renderReviewInfo = (review: ReviewRecord) => {
    const annotations = parseAnnotations(review.annotations);
    return (
      <div className="mt-6 p-4 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
        <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
          <MessageSquare className="w-5 h-5 inline mr-2 text-[#B23A48]" />
          审稿意见
        </h4>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="w-4 h-4 text-[#B23A48]" />
              <span className="text-sm text-gray-600">审稿人:</span>
              <span className="font-medium text-[#2C1810]">{review.reviewer?.name || '未知'}</span>
            </div>
            <StatusBadge status={review.status} type="review" />
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4 text-[#B23A48]" />
            <span>{formatDate(review.createdAt)}</span>
          </div>
          <div className="mt-3 p-3 bg-white rounded border border-[#D4C5A9]">
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{review.comments}</p>
          </div>
          {annotations && annotations.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium text-gray-700 mb-2">批注:</p>
              <div className="space-y-2">
                {annotations.map((annotation, idx) => (
                  <div key={idx} className="p-2 bg-yellow-50 border border-yellow-200 rounded text-sm">
                    <p className="text-yellow-800 font-medium">"{annotation.text}"</p>
                    <p className="text-gray-600 mt-1">{annotation.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold text-[#2C1810]">
            <span className="border-l-4 border-[#B23A48] pl-3">版本历史</span>
          </h2>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <History className="w-4 h-4" />
            <span>共 {versions.length} 个版本</span>
          </div>
        </div>
        <p className="text-gray-600 text-sm ml-7">
          查看和比较章节的历史版本，追溯内容演变过程
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-[#D4C5A9] p-5 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <FileText className="w-4 h-4 inline mr-1.5 text-[#B23A48]" />
          选择章节
        </label>
        <select
          value={selectedChapterId || ''}
          onChange={handleChapterChange}
          className="w-full md:w-1/2 px-4 py-2.5 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white text-[#2C1810]"
        >
          <option value="">请选择要查看的章节</option>
          {chapters.map((chapter) => (
            <option key={chapter.id} value={chapter.id}>
              {chapter.title}
            </option>
          ))}
        </select>
      </div>

      {!selectedChapterId ? (
        <Empty message="请选择章节以查看版本历史" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-[#D4C5A9] overflow-hidden">
              <div className="px-5 py-3 bg-gradient-to-r from-[#FBF5E6] to-white border-b border-[#D4C5A9]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <GitCompare className="w-4 h-4 text-[#B23A48]" />
                    <span className="font-medium text-[#2C1810]">版本列表</span>
                  </div>
                  {compareIds.length > 0 && (
                    <button
                      onClick={clearCompare}
                      className="text-xs text-[#B23A48] hover:text-[#8B2500] flex items-center space-x-1"
                    >
                      <X className="w-3 h-3" />
                      <span>清除对比</span>
                    </button>
                  )}
                </div>
                {compareIds.length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    已选择 {compareIds.length}/2 个版本进行对比
                  </p>
                )}
              </div>

              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#B23A48]"></div>
                </div>
              ) : versions.length === 0 ? (
                <div className="py-12 text-center text-gray-500">
                  <History className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>暂无版本记录</p>
                </div>
              ) : (
                <div className="max-h-[calc(100vh-400px)] overflow-y-auto">
                  <div className="relative pl-8 pr-4 py-4">
                    <div className="absolute left-5 top-4 bottom-4 w-0.5 bg-[#D4C5A9]"></div>

                    {versions.map((version, index) => (
                      <div
                        key={version.id}
                        className={cn(
                          'relative mb-6 last:mb-0 cursor-pointer group',
                          selectedVersionId === version.id && 'z-10'
                        )}
                      >
                        <div
                          className={cn(
                            'absolute -left-5 w-3 h-3 rounded-full border-2 transition-all',
                            selectedVersionId === version.id
                              ? 'bg-[#B23A48] border-[#B23A48] scale-125'
                              : 'bg-white border-[#D4C5A9] group-hover:border-[#B23A48]'
                          )}
                        ></div>

                        <div
                          className={cn(
                            'ml-2 p-4 rounded-lg border transition-all',
                            selectedVersionId === version.id
                              ? 'border-[#B23A48] bg-[#FBF5E6] shadow-sm'
                              : 'border-transparent hover:border-[#D4C5A9] hover:bg-gray-50'
                          )}
                          onClick={() => handleVersionClick(version)}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={compareIds.includes(version.id)}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  handleCompareCheck(version.id);
                                }}
                                className="w-4 h-4 text-[#B23A48] border-[#D4C5A9] rounded focus:ring-[#B23A48]"
                              />
                              <span className="font-semibold text-[#2C1810]">
                                v{version.versionNumber}
                              </span>
                            </div>
                            {index === 0 && (
                              <span className="text-xs bg-[#B23A48] text-white px-2 py-0.5 rounded-full">
                                最新
                              </span>
                            )}
                          </div>

                          <p className="text-sm text-gray-700 mb-2 line-clamp-1">
                            {version.title}
                          </p>

                          <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                            {version.changeLog}
                          </p>

                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center space-x-1.5 text-gray-500">
                              <User className="w-3 h-3 text-[#B23A48]" />
                              <span>{version.creator?.name || '未知'}</span>
                            </div>
                            <div className="flex items-center space-x-1.5 text-gray-500">
                              <Clock className="w-3 h-3 text-[#B23A48]" />
                              <span>{formatDateOnly(version.createdAt)}</span>
                            </div>
                            <div className="pt-2">
                              <StatusBadge
                                status={getVersionStatus(version) as any}
                                type="review"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm border border-[#D4C5A9] overflow-hidden">
              <div className="px-5 py-3 bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white">
                <h3 className="font-medium">
                  {versionDiff ? '版本对比' : selectedVersion ? '版本详情' : '选择版本查看详情'}
                </h3>
              </div>

              {versionDiff ? (
                <div className="p-5">
                  {compareLoading ? (
                    <div className="flex justify-center items-center py-16">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
                    </div>
                  ) : (
                    <>
                      <div className="mb-6 p-4 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">旧版本</p>
                            <p className="font-semibold text-[#2C1810]">
                              v{versionDiff.oldVersion.versionNumber}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(versionDiff.oldVersion.createdAt)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-gray-500 mb-1">新版本</p>
                            <p className="font-semibold text-[#2C1810]">
                              v{versionDiff.newVersion.versionNumber}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(versionDiff.newVersion.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {renderDiffLegend()}

                      {versionDiff.titleDiff && versionDiff.titleDiff.length > 0 && (
                        <div className="mb-6">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">标题差异</h4>
                          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-[#2C1810] leading-relaxed">
                              {renderDiffContent(versionDiff.titleDiff)}
                            </p>
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">内容差异</h4>
                        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 max-h-[500px] overflow-y-auto">
                          <div className="text-[#2C1810] leading-relaxed whitespace-pre-wrap">
                            {renderDiffContent(versionDiff.contentDiff)}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ) : selectedVersion ? (
                <div className="p-5">
                  {detailLoading ? (
                    <div className="flex justify-center items-center py-16">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
                    </div>
                  ) : (
                    <>
                      <div className="mb-6 pb-4 border-b border-[#D4C5A9]">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="text-xl font-bold text-[#2C1810]">
                            {selectedVersion.title}
                          </h3>
                          <span className="bg-[#B23A48] text-white px-3 py-1 rounded-full text-sm font-medium">
                            v{selectedVersion.versionNumber}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                          <div className="flex items-center space-x-1.5">
                            <User className="w-4 h-4 text-[#B23A48]" />
                            <span>{selectedVersion.creator?.name || '未知'}</span>
                          </div>
                          <div className="flex items-center space-x-1.5">
                            <Calendar className="w-4 h-4 text-[#B23A48]" />
                            <span>{formatDate(selectedVersion.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      {selectedVersion.changeLog && (
                        <div className="mb-6 p-4 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">
                            <Minus className="w-4 h-4 inline mr-1.5 text-[#B23A48]" />
                            变更说明
                          </h4>
                          <p className="text-gray-700">{selectedVersion.changeLog}</p>
                        </div>
                      )}

                      <div className="mb-6">
                        <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
                          <FileText className="w-5 h-5 inline mr-2 text-[#B23A48]" />
                          版本内容
                        </h4>
                        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 max-h-[400px] overflow-y-auto">
                          <div className="text-[#2C1810] leading-relaxed whitespace-pre-wrap">
                            {selectedVersion.content}
                          </div>
                        </div>
                      </div>

                      {selectedVersion.review && renderReviewInfo(selectedVersion.review)}
                    </>
                  )}
                </div>
              ) : (
                <div className="p-12 text-center text-gray-500">
                  <History className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium text-gray-600 mb-2">请选择一个版本</p>
                  <p className="text-sm">点击左侧版本列表查看详情，或勾选两个版本进行对比</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VersionsPage;

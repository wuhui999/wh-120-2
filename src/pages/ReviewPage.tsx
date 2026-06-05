import React, { useState, useEffect, useCallback } from 'react';
import {
  FileCheck,
  BookOpen,
  User,
  Clock,
  MessageSquare,
  CheckCircle,
  XCircle,
  AlertCircle,
  Link2,
  History,
  FileText,
} from 'lucide-react';
import { reviewAPI, chapterAPI, citationAPI } from '../api';
import { useAppStore } from '../store';
import { cn, formatDate } from '../utils';
import StatusBadge from '../components/StatusBadge';
import Empty from '../components/Empty';
import type {
  Chapter,
  Citation,
  ReviewRecord,
  ReviewStatus,
} from '../../shared/types';

const ReviewPage: React.FC = () => {
  const { user } = useAppStore();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [reviewHistory, setReviewHistory] = useState<ReviewRecord[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [comments, setComments] = useState('');
  const [annotations, setAnnotations] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ comments?: string }>({});

  const fetchChapters = useCallback(async () => {
    setLoading(true);
    try {
      const response = await reviewAPI.list({ status: 'pending' });
      const data = response.data || response || [];
      setChapters(data);
    } catch (error) {
      console.error('获取待审稿列表失败:', error);
      setChapters([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChapters();
  }, [fetchChapters]);

  const handleSelectChapter = async (chapter: Chapter) => {
    if (selectedChapter?.id === chapter.id) return;

    setDetailLoading(true);
    setSelectedChapter(chapter);
    setComments('');
    setAnnotations('');
    setErrors({});

    try {
      const [chapterResponse, citationsResponse, historyResponse] = await Promise.all([
        chapterAPI.get(chapter.id),
        citationAPI.list({ chapterId: chapter.id }),
        reviewAPI.list({ chapterId: chapter.id }),
      ]);

      setSelectedChapter(chapterResponse.data || chapterResponse);
      setCitations(citationsResponse.data || citationsResponse || []);
      setReviewHistory(historyResponse.data || historyResponse || []);
    } catch (error) {
      console.error('获取章节详情失败:', error);
    } finally {
      setDetailLoading(false);
    }
  };

  const validateForm = (status: ReviewStatus): boolean => {
    const newErrors: { comments?: string } = {};

    if ((status === 'rejected' || status === 'need_more') && !comments.trim()) {
      newErrors.comments = '请填写审稿意见';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmitReview = async (status: ReviewStatus) => {
    if (!selectedChapter) return;
    if (!validateForm(status)) return;

    setSubmitting(true);
    try {
      await reviewAPI.create({
        chapterId: selectedChapter.id,
        status,
        comments,
        annotations: annotations || undefined,
      });

      await fetchChapters();
      setSelectedChapter(null);
      setCitations([]);
      setReviewHistory([]);
      setComments('');
      setAnnotations('');
    } catch (error) {
      console.error('提交审稿意见失败:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getReviewStatusIcon = (status: ReviewStatus) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'need_more':
        return <AlertCircle className="w-4 h-4 text-orange-600" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-600" />;
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold text-[#2C1810]">
            <span className="border-l-4 border-[#B23A48] pl-3">审稿工作台</span>
          </h2>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <FileCheck className="w-4 h-4" />
            <span>待审稿 {chapters.length} 篇</span>
          </div>
        </div>
        <p className="text-gray-600 text-sm ml-7">
          审核地方志章节内容，确保史料准确、引用规范
        </p>
      </div>

      <div className="flex gap-6 h-[calc(100vh-280px)] min-h-[600px]">
        <div className="w-80 flex-shrink-0 bg-white rounded-lg border border-[#D4C5A9] shadow-sm flex flex-col overflow-hidden">
          <div className="px-4 py-3 bg-gradient-to-r from-[#FBF5E6] to-white border-b border-[#D4C5A9]">
            <h3 className="font-semibold text-[#2C1810] flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-[#B23A48]" />
              <span>待审稿章节</span>
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#B23A48]"></div>
              </div>
            ) : chapters.length === 0 ? (
              <Empty message="暂无待审稿章节" className="py-12" />
            ) : (
              <div className="divide-y divide-gray-100">
                {chapters.map((chapter) => (
                  <div
                    key={chapter.id}
                    onClick={() => handleSelectChapter(chapter)}
                    className={cn(
                      'p-4 cursor-pointer transition-all border-l-4',
                      selectedChapter?.id === chapter.id
                        ? 'bg-[#FBF5E6] border-[#B23A48]'
                        : 'bg-white border-transparent hover:bg-gray-50 hover:border-[#D4C5A9]'
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-[#2C1810] text-sm line-clamp-2 flex-1 pr-2">
                        {chapter.title}
                      </h4>
                      <StatusBadge
                        status={chapter.status}
                        type="chapter"
                        className="flex-shrink-0"
                      />
                    </div>
                    <div className="space-y-1 text-xs text-gray-500">
                      <div className="flex items-center space-x-1.5">
                        <User className="w-3 h-3 text-[#B23A48]" />
                        <span>{chapter.compiler?.name || '未知编纂员'}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Clock className="w-3 h-3 text-[#B23A48]" />
                        <span>{formatDate(chapter.updatedAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col bg-white rounded-lg border border-[#D4C5A9] shadow-sm overflow-hidden">
          {!selectedChapter ? (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
              <div className="w-20 h-20 rounded-full bg-[#FBF5E6] flex items-center justify-center mb-4">
                <FileCheck className="w-10 h-10 text-[#B23A48] opacity-60" />
              </div>
              <p className="text-lg font-medium text-[#2C1810]">请选择待审稿章节</p>
              <p className="text-sm text-gray-500 mt-1">点击左侧章节列表开始审稿</p>
            </div>
          ) : detailLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
            </div>
          ) : (
            <>
              <div className="px-5 py-3 bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="w-5 h-5" />
                  <h3 className="font-semibold text-lg">{selectedChapter.title}</h3>
                </div>
                <StatusBadge
                  status={selectedChapter.status}
                  type="chapter"
                  className="bg-white/20 text-white border border-white/30"
                />
              </div>

              <div className="flex-1 overflow-y-auto">
                <div className="p-5 space-y-6">
                  <div className="bg-[#FBF5E6] rounded-lg border border-[#D4C5A9] p-4">
                    <h4 className="font-semibold text-[#2C1810] mb-3 flex items-center space-x-2">
                      <BookOpen className="w-4 h-4 text-[#B23A48]" />
                      <span>章节内容</span>
                    </h4>
                    <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap bg-white p-4 rounded border border-[#D4C5A9] min-h-[120px]">
                      {selectedChapter.content || (
                        <span className="text-gray-400 italic">暂无内容</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#FBF5E6] rounded-lg border border-[#D4C5A9] p-4">
                    <h4 className="font-semibold text-[#2C1810] mb-3 flex items-center space-x-2">
                      <Link2 className="w-4 h-4 text-[#B23A48]" />
                      <span>引用来源</span>
                      <span className="text-xs font-normal text-gray-500">
                        ({citations.length} 条)
                      </span>
                    </h4>
                    {citations.length === 0 ? (
                      <p className="text-sm text-gray-500 py-3 text-center bg-white rounded border border-[#D4C5A9]">
                        暂无引用资料
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {citations.map((citation) => (
                          <div
                            key={citation.id}
                            className="bg-white rounded border border-[#D4C5A9] p-3"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs bg-[#B23A48]/10 text-[#B23A48] px-2 py-0.5 rounded">
                                  {citation.locationInChapter}
                                </span>
                                <span className="text-sm font-medium text-[#2C1810]">
                                  {citation.material?.title || '未知资料'}
                                </span>
                              </div>
                              <span className="text-xs text-gray-500">
                                来源: {citation.material?.source || '未知'}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 italic pl-2 border-l-2 border-[#D4C5A9]">
                              "{citation.excerpt}"
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#FBF5E6] rounded-lg border border-[#D4C5A9] p-4">
                    <h4 className="font-semibold text-[#2C1810] mb-3 flex items-center space-x-2">
                      <MessageSquare className="w-4 h-4 text-[#B23A48]" />
                      <span>审稿意见</span>
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          批注内容
                        </label>
                        <textarea
                          value={annotations}
                          onChange={(e) => setAnnotations(e.target.value)}
                          placeholder="可填写具体的内容批注、修改建议等（选填）"
                          rows={3}
                          className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] resize-none bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          审稿结论
                          <span className="text-red-500 ml-1">*</span>
                        </label>
                        <textarea
                          value={comments}
                          onChange={(e) => {
                            setComments(e.target.value);
                            if (errors.comments) setErrors({});
                          }}
                          placeholder="请填写审稿结论和意见（退回或需要补证时必填）"
                          rows={3}
                          className={cn(
                            'w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] resize-none bg-white text-sm',
                            errors.comments ? 'border-red-500' : 'border-[#D4C5A9]'
                          )}
                        />
                        {errors.comments && (
                          <p className="text-red-500 text-xs mt-1 flex items-center space-x-1">
                            <AlertCircle className="w-3 h-3" />
                            <span>{errors.comments}</span>
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-end space-x-3 pt-2">
                        <button
                          onClick={() => handleSubmitReview('rejected')}
                          disabled={submitting}
                          className="flex items-center space-x-1.5 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>退回</span>
                        </button>
                        <button
                          onClick={() => handleSubmitReview('need_more')}
                          disabled={submitting}
                          className="flex items-center space-x-1.5 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <AlertCircle className="w-4 h-4" />
                          <span>需要补证</span>
                        </button>
                        <button
                          onClick={() => handleSubmitReview('approved')}
                          disabled={submitting}
                          className="flex items-center space-x-1.5 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>通过</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#FBF5E6] rounded-lg border border-[#D4C5A9] p-4">
                    <h4 className="font-semibold text-[#2C1810] mb-3 flex items-center space-x-2">
                      <History className="w-4 h-4 text-[#B23A48]" />
                      <span>历史审稿记录</span>
                    </h4>
                    {reviewHistory.length === 0 ? (
                      <p className="text-sm text-gray-500 py-3 text-center bg-white rounded border border-[#D4C5A9]">
                        暂无审稿记录
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {reviewHistory.map((record) => (
                          <div
                            key={record.id}
                            className="bg-white rounded border border-[#D4C5A9] p-4"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-3">
                                <div className="flex items-center space-x-1.5">
                                  {getReviewStatusIcon(record.status)}
                                  <StatusBadge
                                    status={record.status}
                                    type="review"
                                  />
                                </div>
                                <span className="text-sm text-gray-600">
                                  <User className="w-3 h-3 inline mr-1 text-[#B23A48]" />
                                  {record.reviewer?.name || '未知审稿人'}
                                </span>
                              </div>
                              <span className="text-xs text-gray-500 flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{formatDate(record.createdAt)}</span>
                              </span>
                            </div>
                            <div className="text-sm text-gray-700 space-y-2">
                              {record.comments && (
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">审稿意见：</p>
                                  <p className="pl-2 border-l-2 border-[#D4C5A9]">
                                    {record.comments}
                                  </p>
                                </div>
                              )}
                              {record.annotations && (
                                <div>
                                  <p className="text-xs text-gray-500 mb-1">批注内容：</p>
                                  <p className="pl-2 border-l-2 border-[#D4C5A9] text-gray-600">
                                    {record.annotations}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;

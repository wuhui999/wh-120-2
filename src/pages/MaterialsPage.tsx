import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  MapPin,
  Calendar,
  Tag,
  FileText,
  Image,
  BookOpen,
  Users,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  Edit3,
  Trash2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  File,
  Link2,
  Shield,
  History,
  User,
} from 'lucide-react';
import { materialAPI, citationAPI, authorizationAPI, materialStatusHistoryAPI } from '../api';
import { useAppStore } from '../store';
import { cn, formatDate, formatDateOnly, hasPermission } from '../utils';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';
import Empty from '../components/Empty';
import type {
  Material,
  MaterialStatus,
  MaterialType,
  UserRole,
  Citation,
  Authorization,
  MaterialStatusHistory,
} from '../../shared/types';
import {
  MaterialStatusLabels,
  MaterialTypeLabels,
  AuthScopeLabels,
} from '../../shared/types';

const TOWNS = [
  '城关镇', '城郊乡', '太平镇', '双龙镇', '凤鸣镇',
  '古溪镇', '永安镇', '新桥镇', '永和镇', '清水镇',
];

const DECADES = [
  '1940年代', '1950年代', '1960年代', '1970年代', '1980年代',
  '1990年代', '2000年代', '2010年代', '2020年代',
];

const TOPICS = [
  '历史事件', '人物传记', '民俗文化', '建筑古迹',
  '革命历史', '经济发展', '教育文化', '医疗卫生',
  '民间传说', '地名由来',
];

const STATUS_OPTIONS: MaterialStatus[] = [
  'draft', 'pending_review', 'pending_compile', 'adopted', 'rejected', 'restricted',
];

const TYPE_OPTIONS: MaterialType[] = [
  'photo', 'oral', 'genealogy', 'placename', 'other',
];

interface FilterParams {
  town?: string;
  decade?: string;
  topic?: string;
  status?: MaterialStatus;
  type?: MaterialType;
  keyword?: string;
}

const getTypeIcon = (type: MaterialType) => {
  switch (type) {
    case 'photo':
      return Image;
    case 'oral':
      return Users;
    case 'genealogy':
      return BookOpen;
    case 'placename':
      return MapPin;
    default:
      return FileText;
  }
};

const MaterialsPage: React.FC = () => {
  const { user } = useAppStore();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [citations, setCitations] = useState<Citation[]>([]);
  const [authorizations, setAuthorizations] = useState<Authorization[]>([]);
  const [statusHistory, setStatusHistory] = useState<MaterialStatusHistory[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState<FilterParams>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<Partial<Material>>({});
  const [editSaving, setEditSaving] = useState(false);
  const [showStatusCommentDialog, setShowStatusCommentDialog] = useState<{
    show: boolean;
    status: MaterialStatus | null;
  }>({ show: false, status: null });
  const [statusComment, setStatusComment] = useState('');
  const itemsPerPage = 9;

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        ...(filters.town && { town: filters.town }),
        ...(filters.decade && { decade: filters.decade }),
        ...(filters.topic && { topic: filters.topic }),
        ...(filters.status && { status: filters.status }),
        ...(filters.type && { type: filters.type }),
      };
      const response = await materialAPI.list(params);
      let data = response.data || response || [];
      
      if (filters.keyword && filters.keyword.trim()) {
        const keyword = filters.keyword.toLowerCase();
        data = data.filter((m: Material) =>
          m.title.toLowerCase().includes(keyword) ||
          m.description.toLowerCase().includes(keyword) ||
          m.location.toLowerCase().includes(keyword)
        );
      }
      
      setMaterials(data);
      setTotalPages(Math.max(1, Math.ceil(data.length / itemsPerPage)));
      setCurrentPage(1);
    } catch (error) {
      console.error('获取资料列表失败:', error);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  const handleViewDetail = async (material: Material) => {
    setDetailLoading(true);
    try {
      const [detailResponse, citationsResponse, authResponse, historyResponse] = await Promise.all([
        materialAPI.get(material.id),
        citationAPI.list({ materialId: material.id }),
        authorizationAPI.list({ materialId: material.id }),
        materialStatusHistoryAPI.getByMaterialId(material.id),
      ]);
      
      setSelectedMaterial(detailResponse.data || detailResponse);
      setCitations(citationsResponse.data || citationsResponse || []);
      setAuthorizations(authResponse.data || authResponse || []);
      setStatusHistory(historyResponse || []);
    } catch (error) {
      console.error('获取资料详情失败:', error);
      setSelectedMaterial(material);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedMaterial(null);
    setCitations([]);
    setAuthorizations([]);
    setStatusHistory([]);
  };

  const openStatusCommentDialog = (status: MaterialStatus) => {
    setShowStatusCommentDialog({ show: true, status });
    setStatusComment('');
  };

  const closeStatusCommentDialog = () => {
    setShowStatusCommentDialog({ show: false, status: null });
    setStatusComment('');
  };

  const confirmStatusUpdate = async () => {
    if (!selectedMaterial || !showStatusCommentDialog.status) return;
    try {
      await handleStatusUpdate(selectedMaterial.id, showStatusCommentDialog.status, statusComment);
      closeStatusCommentDialog();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const handleFilterChange = (key: keyof FilterParams, value: string | undefined) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleResetFilters = () => {
    setFilters({});
  };

  const handleStatusUpdate = async (id: number, status: MaterialStatus, comments?: string) => {
    try {
      await materialAPI.updateStatus(id, status, comments);
      await fetchMaterials();
      if (selectedMaterial?.id === id) {
        setSelectedMaterial((prev) => prev ? { ...prev, status } : null);
        const updatedHistory = await materialStatusHistoryAPI.getByMaterialId(id);
        setStatusHistory(updatedHistory || []);
      }
    } catch (error) {
      console.error('更新状态失败:', error);
      throw error;
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('确定要删除这条资料吗？')) {
      try {
        await materialAPI.delete(id);
        await fetchMaterials();
        handleCloseDetail();
      } catch (error) {
        console.error('删除失败:', error);
      }
    }
  };

  const handleEdit = () => {
    if (!selectedMaterial) return;
    setEditFormData({
      title: selectedMaterial.title,
      type: selectedMaterial.type,
      era: selectedMaterial.era || '',
      location: selectedMaterial.location || '',
      town: selectedMaterial.town || '',
      source: selectedMaterial.source || '',
      description: selectedMaterial.description || '',
      tags: selectedMaterial.tags || '',
    });
    setIsEditing(true);
  };

  const handleEditChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveEdit = async () => {
    if (!selectedMaterial || !editFormData.title?.trim()) {
      alert('请填写资料标题');
      return;
    }

    setEditSaving(true);
    try {
      await materialAPI.update(selectedMaterial.id, editFormData);
      await fetchMaterials();
      const updated = await materialAPI.get(selectedMaterial.id);
      setSelectedMaterial(updated.data || updated);
      setIsEditing(false);
      alert('保存成功');
    } catch (error: any) {
      console.error('保存失败:', error);
      const errorMsg = error?.response?.data?.error || error?.message || '保存失败，请稍后重试';
      alert(errorMsg);
    } finally {
      setEditSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditFormData({});
  };

  const paginatedMaterials = materials.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const canEdit = (material: Material) => {
    if (!user) return false;
    if (hasPermission(user.role, ['admin' as UserRole])) return true;
    if (hasPermission(user.role, ['compiler' as UserRole])) return true;
    return material.contributorId === user.id && material.status === 'draft';
  };

  const canReview = () => {
    return hasPermission(user?.role, ['expert' as UserRole, 'admin' as UserRole]);
  };

  const canDelete = (material: Material) => {
    if (!user) return false;
    if (hasPermission(user.role, ['admin' as UserRole])) return true;
    return material.contributorId === user.id && material.status === 'draft';
  };

  const getAuthScopeColor = (scope: string) => {
    switch (scope) {
      case 'full':
        return 'bg-green-100 text-green-800';
      case 'internal':
        return 'bg-blue-100 text-blue-800';
      case 'limited':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold text-[#2C1810]">
            <span className="border-l-4 border-[#B23A48] pl-3">资料库</span>
          </h2>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <BookOpen className="w-4 h-4" />
            <span>共 {materials.length} 条资料</span>
          </div>
        </div>
        <p className="text-gray-600 text-sm ml-7">
          浏览、搜索和管理地方志资料，传承历史文化记忆
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-[#D4C5A9] mb-6 overflow-hidden">
        <div
          className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-[#FBF5E6] to-white border-b border-[#D4C5A9] cursor-pointer"
          onClick={() => setShowFilters(!showFilters)}
        >
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-[#B23A48]" />
            <span className="font-medium text-[#2C1810]">筛选条件</span>
            {Object.values(filters).some(Boolean) && (
              <span className="bg-[#B23A48] text-white text-xs px-2 py-0.5 rounded-full">
                {Object.values(filters).filter(Boolean).length}
              </span>
            )}
          </div>
          <ChevronRight
            className={cn(
              'w-5 h-5 text-gray-500 transition-transform',
              showFilters && 'rotate-90'
            )}
          />
        </div>

        {showFilters && (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  乡镇
                </label>
                <select
                  value={filters.town || ''}
                  onChange={(e) => handleFilterChange('town', e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部乡镇</option>
                  {TOWNS.map((town) => (
                    <option key={town} value={town}>
                      {town}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  年代
                </label>
                <select
                  value={filters.decade || ''}
                  onChange={(e) => handleFilterChange('decade', e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部年代</option>
                  {DECADES.map((decade) => (
                    <option key={decade} value={decade}>
                      {decade}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <Tag className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  主题
                </label>
                <select
                  value={filters.topic || ''}
                  onChange={(e) => handleFilterChange('topic', e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部主题</option>
                  {TOPICS.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <Clock className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  审核状态
                </label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => handleFilterChange('status', e.target.value as MaterialStatus | '')}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部状态</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {MaterialStatusLabels[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <FileText className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  资料类型
                </label>
                <select
                  value={filters.type || ''}
                  onChange={(e) => handleFilterChange('type', e.target.value as MaterialType | '')}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部类型</option>
                  {TYPE_OPTIONS.map((type) => (
                    <option key={type} value={type}>
                      {MaterialTypeLabels[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <Search className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  关键词搜索
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={filters.keyword || ''}
                    onChange={(e) => handleFilterChange('keyword', e.target.value)}
                    placeholder="搜索标题、描述、地点..."
                    className="w-full px-3 py-2 pl-9 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48]"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                重置筛选
              </button>
              <button
                onClick={fetchMaterials}
                className="px-4 py-2 text-sm text-white bg-[#B23A48] hover:bg-[#8B2500] rounded-md transition-colors"
              >
                搜索
              </button>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
        </div>
      ) : paginatedMaterials.length === 0 ? (
        <Empty message="暂无符合条件的资料" />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-6">
            {paginatedMaterials.map((material) => {
              const TypeIcon = getTypeIcon(material.type);
              return (
                <div
                  key={material.id}
                  onClick={() => handleViewDetail(material)}
                  className="bg-white rounded-lg border border-[#D4C5A9] shadow-sm hover:shadow-md hover:border-[#B23A48]/50 transition-all cursor-pointer group overflow-hidden"
                >
                  <div className="h-2 bg-gradient-to-r from-[#8B2500] to-[#B23A48]"></div>
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-full bg-[#FBF5E6] flex items-center justify-center">
                          <TypeIcon className="w-4 h-4 text-[#B23A48]" />
                        </div>
                        <span className="text-xs text-gray-500">
                          {MaterialTypeLabels[material.type]}
                        </span>
                      </div>
                      <StatusBadge status={material.status} />
                    </div>

                    <h3 className="text-lg font-semibold text-[#2C1810] mb-2 line-clamp-2 group-hover:text-[#B23A48] transition-colors min-h-[3.5rem]">
                      {material.title}
                    </h3>

                    <p className="text-sm text-gray-600 mb-4 line-clamp-2 min-h-[2.5rem]">
                      {material.description}
                    </p>

                    <div className="space-y-2 text-xs text-gray-500">
                      <div className="flex items-center space-x-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B23A48]" />
                        <span className="truncate">{material.location}</span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B23A48]" />
                        <span>{material.era}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span>{formatDateOnly(material.createdAt)}</span>
                        <span className="flex items-center text-[#B23A48] group-hover:translate-x-1 transition-transform">
                          查看详情
                          <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center space-x-2 bg-white rounded-lg border border-[#D4C5A9] py-3">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-md border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={cn(
                    'w-9 h-9 rounded-md text-sm font-medium transition-colors',
                    currentPage === page
                      ? 'bg-[#B23A48] text-white'
                      : 'border border-gray-300 hover:bg-gray-50'
                  )}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-md border border-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {selectedMaterial && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold">资料详情</h3>
              <button
                onClick={handleCloseDetail}
                className="p-1 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex-1 flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-6">
                {isEditing ? (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        资料标题 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={editFormData.title || ''}
                        onChange={handleEditChange}
                        className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          资料类型 <span className="text-red-500">*</span>
                        </label>
                        <select
                          name="type"
                          value={editFormData.type || ''}
                          onChange={handleEditChange}
                          className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
                        >
                          <option value="">请选择类型</option>
                          {TYPE_OPTIONS.map((type) => (
                            <option key={type} value={type}>
                              {MaterialTypeLabels[type]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <Calendar className="w-4 h-4 inline mr-1" />
                          年代
                        </label>
                        <input
                          type="text"
                          name="era"
                          value={editFormData.era || ''}
                          onChange={handleEditChange}
                          className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
                          placeholder="如：1950年代"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          <MapPin className="w-4 h-4 inline mr-1" />
                          地点
                        </label>
                        <input
                          type="text"
                          name="location"
                          value={editFormData.location || ''}
                          onChange={handleEditChange}
                          className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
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
                          value={editFormData.town || ''}
                          onChange={handleEditChange}
                          className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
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
                          value={editFormData.source || ''}
                          onChange={handleEditChange}
                          className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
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
                          value={editFormData.tags || ''}
                          onChange={handleEditChange}
                          className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6]"
                          placeholder="多个标签用逗号分隔"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        资料描述 <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="description"
                        value={editFormData.description || ''}
                        onChange={handleEditChange}
                        rows={8}
                        className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6] resize-none"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mb-6">
                      <div className="flex items-start justify-between mb-4">
                        <h2 className="text-2xl font-bold text-[#2C1810]">
                          {selectedMaterial.title}
                        </h2>
                        <StatusBadge status={selectedMaterial.status} />
                      </div>

                      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                        <div className="flex items-center space-x-1.5">
                          <FileText className="w-4 h-4 text-[#B23A48]" />
                          <span>{MaterialTypeLabels[selectedMaterial.type]}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <MapPin className="w-4 h-4 text-[#B23A48]" />
                          <span>{selectedMaterial.location}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <Calendar className="w-4 h-4 text-[#B23A48]" />
                          <span>{selectedMaterial.era}</span>
                        </div>
                        {selectedMaterial.town && (
                          <div className="flex items-center space-x-1.5">
                            <MapPin className="w-4 h-4 text-[#B23A48]" />
                            <span>{selectedMaterial.town}</span>
                          </div>
                        )}
                        <div className="flex items-center space-x-1.5">
                          <User className="w-4 h-4 text-[#B23A48]" />
                          <span>来源: {selectedMaterial.source}</span>
                        </div>
                        {selectedMaterial.contributor && (
                          <div className="flex items-center space-x-1.5">
                            <Users className="w-4 h-4 text-[#B23A48]" />
                            <span>投稿人: {selectedMaterial.contributor.name}</span>
                          </div>
                        )}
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
                  </>
                )}

                {selectedMaterial.attachments && selectedMaterial.attachments.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
                      <File className="w-5 h-5 inline mr-2 text-[#B23A48]" />
                      附件资料
                    </h4>
                    <div className="space-y-2">
                      {selectedMaterial.attachments.map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between p-3 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]"
                        >
                          <div className="flex items-center space-x-3">
                            {att.mimetype.startsWith('image/') ? (
                              <Image className="w-8 h-8 text-[#B23A48]" />
                            ) : (
                              <File className="w-8 h-8 text-[#B23A48]" />
                            )}
                            <div>
                              <p className="font-medium text-[#2C1810]">
                                {att.originalName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {(att.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <button className="flex items-center space-x-1 px-3 py-1.5 bg-[#B23A48] text-white text-sm rounded hover:bg-[#8B2500] transition-colors">
                            <Download className="w-4 h-4" />
                            <span>下载</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-6">
                  <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
                    <Shield className="w-5 h-5 inline mr-2 text-[#B23A48]" />
                    授权信息
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
                      <p className="text-sm text-gray-600 mb-1">授权范围</p>
                      <span
                        className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          getAuthScopeColor(selectedMaterial.authScope)
                        )}
                      >
                        {AuthScopeLabels[selectedMaterial.authScope]}
                      </span>
                    </div>
                    <div className="p-4 bg-[#FBF5E6] rounded-lg border border-[#D4C5A9]">
                      <p className="text-sm text-gray-600 mb-1">授权到期日期</p>
                      <p className="font-medium text-[#2C1810]">
                        {selectedMaterial.authExpireDate
                          ? formatDateOnly(selectedMaterial.authExpireDate)
                          : '长期有效'}
                      </p>
                    </div>
                  </div>

                  {authorizations.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">授权记录</p>
                      <div className="space-y-2">
                        {authorizations.map((auth) => (
                          <div
                            key={auth.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm"
                          >
                            <div className="flex items-center space-x-3">
                              <Shield className="w-4 h-4 text-[#B23A48]" />
                              <div>
                                <span
                                  className={cn(
                                    'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mr-2',
                                    getAuthScopeColor(auth.scope)
                                  )}
                                >
                                  {AuthScopeLabels[auth.scope]}
                                </span>
                                <span className="text-gray-600">
                                  {auth.granter?.name || '管理员'} 授予{' '}
                                  {auth.grantee?.name || '全体用户'}
                                </span>
                              </div>
                            </div>
                            <span className="text-gray-500">
                              {formatDateOnly(auth.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mb-6">
                  <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
                    <Link2 className="w-5 h-5 inline mr-2 text-[#B23A48]" />
                    引用记录
                  </h4>
                  {citations.length === 0 ? (
                    <p className="text-gray-500 text-sm py-4 text-center bg-gray-50 rounded-lg">
                      暂无引用记录
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {citations.map((citation) => (
                        <div
                          key={citation.id}
                          className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-[#2C1810]">
                              引用位置: {citation.locationInChapter}
                            </span>
                            <span className="text-xs text-gray-500">
                              {formatDateOnly(citation.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 italic">
                            "{citation.excerpt}"
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {(hasPermission(user?.role, ['compiler' as UserRole, 'admin' as UserRole, 'expert' as UserRole]) ||
                  (selectedMaterial && user?.id === selectedMaterial.contributorId)) && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold text-[#2C1810] mb-3 pb-2 border-b border-[#D4C5A9]">
                      <History className="w-5 h-5 inline mr-2 text-[#B23A48]" />
                      操作历史
                    </h4>
                    <StatusTimeline history={statusHistory} />
                  </div>
                )}

                <div className="text-sm text-gray-500 pt-4 border-t border-gray-200">
                  <div className="flex flex-wrap gap-6">
                    <div className="flex items-center space-x-1.5">
                      <History className="w-4 h-4" />
                      <span>创建时间: {formatDate(selectedMaterial.createdAt)}</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <Clock className="w-4 h-4" />
                      <span>更新时间: {formatDate(selectedMaterial.updatedAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="border-t border-[#D4C5A9] px-6 py-4 bg-gray-50 flex items-center justify-end space-x-3">
              {isEditing ? (
                <>
                  <button
                    onClick={handleCancelEdit}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    disabled={editSaving}
                    className="flex items-center space-x-1.5 px-4 py-2 bg-[#B23A48] text-white rounded-md hover:bg-[#8B2500] transition-colors disabled:opacity-50"
                  >
                    {editSaving ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>保存中...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>保存修改</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  {canReview() && selectedMaterial.status === 'pending_review' && (
                    <>
                      <button
                        onClick={() => openStatusCommentDialog('pending_compile')}
                        className="flex items-center space-x-1.5 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>通过初审</span>
                      </button>
                      <button
                        onClick={() => openStatusCommentDialog('rejected')}
                        className="flex items-center space-x-1.5 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>退回</span>
                      </button>
                    </>
                  )}
                  {canReview() && selectedMaterial.status === 'pending_compile' && (
                    <button
                      onClick={() => openStatusCommentDialog('adopted')}
                      className="flex items-center space-x-1.5 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>确认采用</span>
                    </button>
                  )}
                  {hasPermission(user?.role, ['compiler' as UserRole, 'admin' as UserRole]) &&
                    selectedMaterial.status === 'adopted' && (
                      <button
                        onClick={() => openStatusCommentDialog('restricted')}
                        className="flex items-center space-x-1.5 px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>设为受限</span>
                      </button>
                    )}
                  {canEdit(selectedMaterial) && !isEditing && (
                    <button
                      onClick={handleEdit}
                      className="flex items-center space-x-1.5 px-4 py-2 bg-[#B23A48] text-white rounded-md hover:bg-[#8B2500] transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>编辑</span>
                    </button>
                  )}
                  {canDelete(selectedMaterial) && (
                    <button
                      onClick={() => handleDelete(selectedMaterial.id)}
                      className="flex items-center space-x-1.5 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>删除</span>
                    </button>
                  )}
                  <button
                    onClick={handleCloseDetail}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                  >
                    关闭
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showStatusCommentDialog.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white px-6 py-4">
              <h3 className="text-lg font-bold">
                {showStatusCommentDialog.status === 'pending_compile' && '通过初审'}
                {showStatusCommentDialog.status === 'rejected' && '退回资料'}
                {showStatusCommentDialog.status === 'adopted' && '确认采用'}
                {showStatusCommentDialog.status === 'restricted' && '设为受限'}
              </h3>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  备注说明（可选）
                </label>
                <textarea
                  value={statusComment}
                  onChange={(e) => setStatusComment(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 border border-[#D4C5A9] rounded-lg focus:ring-2 focus:ring-[#B23A48] focus:border-transparent outline-none bg-[#FBF5E6] resize-none"
                  placeholder={
                    showStatusCommentDialog.status === 'rejected'
                      ? '请填写退回原因，以便投稿人了解具体问题...'
                      : '请填写备注说明（可选）...'
                  }
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={closeStatusCommentDialog}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={confirmStatusUpdate}
                  className={`px-4 py-2 text-white rounded-md transition-colors ${
                    showStatusCommentDialog.status === 'rejected'
                      ? 'bg-red-600 hover:bg-red-700'
                      : showStatusCommentDialog.status === 'restricted'
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  确认
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialsPage;

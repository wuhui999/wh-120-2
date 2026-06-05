import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Plus,
  Edit3,
  Trash2,
  Filter,
  ChevronRight,
  X,
  Save,
  FileText,
  Calendar,
  User as UserIcon,
  AlertTriangle,
  Upload,
  Search,
  ChevronDown,
} from 'lucide-react';
import { authorizationAPI, materialAPI, userAPI } from '../api';
import { useAppStore } from '../store';
import { cn, formatDateOnly, hasPermission } from '../utils';
import StatusBadge from '../components/StatusBadge';
import Empty from '../components/Empty';
import type { Authorization, Material, User, AuthScope } from '../../shared/types';
import { AuthScopeLabels, MaterialTypeLabels } from '../../shared/types';

const SCOPE_OPTIONS: AuthScope[] = ['full', 'internal', 'limited'];

const EXPIRING_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'expiring', label: '30天内到期' },
  { value: 'expired', label: '已过期' },
  { value: 'valid', label: '有效授权' },
];

interface FilterParams {
  materialId?: number;
  scope?: AuthScope;
  expiring?: string;
  keyword?: string;
}

interface AuthFormData {
  materialId: number | null;
  scope: AuthScope;
  restrictions: string;
  grantedBy: number | null;
  expireDate: string;
  authFile: File | null;
}

const AuthorizationsPage: React.FC = () => {
  const { user } = useAppStore();
  const [authorizations, setAuthorizations] = useState<Authorization[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [filters, setFilters] = useState<FilterParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingAuth, setEditingAuth] = useState<Authorization | null>(null);
  const [formData, setFormData] = useState<AuthFormData>({
    materialId: null,
    scope: 'internal',
    restrictions: '',
    grantedBy: null,
    expireDate: '',
    authFile: null,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchMaterials();
    fetchUsers();
  }, []);

  const fetchMaterials = async () => {
    try {
      const response = await materialAPI.list();
      setMaterials(response.data || response || []);
    } catch (error) {
      console.error('获取资料列表失败:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await userAPI.list();
      setUsers(response.data || response || []);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    }
  };

  const fetchAuthorizations = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (filters.materialId) params.materialId = filters.materialId;
      if (filters.scope) params.scope = filters.scope;
      if (filters.expiring === 'expiring') params.expiring = true;
      
      const response = await authorizationAPI.list(params);
      let data = response.data || response || [];
      
      if (filters.keyword && filters.keyword.trim()) {
        const keyword = filters.keyword.toLowerCase();
        data = data.filter((auth: Authorization) =>
          auth.material?.title?.toLowerCase().includes(keyword) ||
          auth.restrictions?.toLowerCase().includes(keyword)
        );
      }
      
      if (filters.expiring === 'expired') {
        const now = new Date();
        data = data.filter((auth: Authorization) => 
          auth.expireDate && new Date(auth.expireDate) < now
        );
      } else if (filters.expiring === 'valid') {
        const now = new Date();
        data = data.filter((auth: Authorization) => 
          !auth.expireDate || new Date(auth.expireDate) >= now
        );
      }
      
      setAuthorizations(data);
    } catch (error) {
      console.error('获取授权列表失败:', error);
      setAuthorizations([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAuthorizations();
  }, [fetchAuthorizations]);

  const isExpiringSoon = (expireDate?: string): boolean => {
    if (!expireDate) return false;
    const expire = new Date(expireDate);
    const now = new Date();
    const diffDays = Math.ceil((expire.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays >= 0;
  };

  const isExpired = (expireDate?: string): boolean => {
    if (!expireDate) return false;
    return new Date(expireDate) < new Date();
  };

  const getExpireStatusColor = (expireDate?: string) => {
    if (isExpired(expireDate)) return 'text-red-600 bg-red-50';
    if (isExpiringSoon(expireDate)) return 'text-red-600 bg-red-50';
    return 'text-gray-600';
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

  const handleFilterChange = (key: keyof FilterParams, value: any) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleResetFilters = () => {
    setFilters({});
  };

  const openAddModal = () => {
    setEditingAuth(null);
    setFormData({
      materialId: null,
      scope: 'internal',
      restrictions: '',
      grantedBy: user?.id || null,
      expireDate: '',
      authFile: null,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const openEditModal = (auth: Authorization) => {
    setEditingAuth(auth);
    setFormData({
      materialId: auth.materialId,
      scope: auth.scope,
      restrictions: auth.restrictions,
      grantedBy: auth.grantedBy,
      expireDate: auth.expireDate || '',
      authFile: null,
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAuth(null);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.materialId) errors.materialId = '请选择资料';
    if (!formData.scope) errors.scope = '请选择授权范围';
    if (!formData.restrictions.trim()) errors.restrictions = '请输入使用限制';
    if (!formData.grantedBy) errors.grantedBy = '请选择授权方';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setSubmitting(true);
    try {
      const submitData = {
        materialId: formData.materialId!,
        scope: formData.scope,
        restrictions: formData.restrictions,
        grantedBy: formData.grantedBy!,
        expireDate: formData.expireDate || undefined,
      };

      if (editingAuth) {
        await authorizationAPI.update(editingAuth.id, submitData);
      } else {
        await authorizationAPI.create(submitData);
      }
      
      await fetchAuthorizations();
      closeModal();
    } catch (error) {
      console.error('保存授权失败:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('确定要删除这条授权记录吗？')) {
      try {
        await authorizationAPI.delete(id);
        await fetchAuthorizations();
      } catch (error) {
        console.error('删除授权失败:', error);
      }
    }
  };

  const getMaterialTitle = (materialId: number) => {
    return materials.find((m) => m.id === materialId)?.title || '未知资料';
  };

  const getUserName = (userId: number) => {
    return users.find((u) => u.id === userId)?.name || '未知用户';
  };

  return (
    <div className="min-h-screen">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-bold text-[#2C1810]">
            <span className="border-l-4 border-[#B23A48] pl-3">授权管理</span>
          </h2>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Shield className="w-4 h-4" />
            <span>共 {authorizations.length} 条授权记录</span>
          </div>
        </div>
        <p className="text-gray-600 text-sm ml-7">
          管理资料的使用授权，确保知识产权合法合规使用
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <FileText className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  资料
                </label>
                <select
                  value={filters.materialId || ''}
                  onChange={(e) => handleFilterChange('materialId', e.target.value ? parseInt(e.target.value) : undefined)}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部资料</option>
                  {materials.map((material) => (
                    <option key={material.id} value={material.id}>
                      {material.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <Shield className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  授权范围
                </label>
                <select
                  value={filters.scope || ''}
                  onChange={(e) => handleFilterChange('scope', e.target.value as AuthScope || undefined)}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  <option value="">全部范围</option>
                  {SCOPE_OPTIONS.map((scope) => (
                    <option key={scope} value={scope}>
                      {AuthScopeLabels[scope]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 inline mr-1.5 text-[#B23A48]" />
                  到期状态
                </label>
                <select
                  value={filters.expiring || ''}
                  onChange={(e) => handleFilterChange('expiring', e.target.value)}
                  className="w-full px-3 py-2 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                >
                  {EXPIRING_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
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
                    placeholder="搜索资料标题、使用限制..."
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
                onClick={fetchAuthorizations}
                className="px-4 py-2 text-sm text-white bg-[#B23A48] hover:bg-[#8B2500] rounded-md transition-colors"
              >
                搜索
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end mb-4">
        <button
          onClick={openAddModal}
          className="flex items-center space-x-2 px-4 py-2 bg-[#B23A48] text-white rounded-md hover:bg-[#8B2500] transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>新增授权</span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B23A48]"></div>
        </div>
      ) : authorizations.length === 0 ? (
        <Empty message="暂无授权记录" />
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-[#D4C5A9] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-[#FBF5E6] to-white border-b border-[#D4C5A9]">
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">资料标题</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">授权范围</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">使用限制</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">授权方</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">授权日期</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">到期日期</th>
                  <th className="px-5 py-3 text-left text-sm font-medium text-[#2C1810]">状态</th>
                  <th className="px-5 py-3 text-center text-sm font-medium text-[#2C1810]">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {authorizations.map((auth) => {
                  const expired = isExpired(auth.expireDate);
                  const expiringSoon = isExpiringSoon(auth.expireDate);
                  return (
                    <tr
                      key={auth.id}
                      className={cn(
                        'hover:bg-gray-50 transition-colors',
                        expired && 'bg-red-50/50'
                      )}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-4 h-4 text-[#B23A48]" />
                          <span className="font-medium text-[#2C1810]">
                            {auth.material?.title || getMaterialTitle(auth.materialId)}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                            getAuthScopeColor(auth.scope)
                          )}
                        >
                          {AuthScopeLabels[auth.scope]}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-gray-600 max-w-xs truncate">
                          {auth.restrictions}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center space-x-1.5 text-sm text-gray-600">
                          <UserIcon className="w-3.5 h-3.5 text-[#B23A48]" />
                          <span>{auth.granter?.name || getUserName(auth.grantedBy)}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-600">
                        {formatDateOnly(auth.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div
                          className={cn(
                            'flex items-center space-x-1.5 text-sm',
                            getExpireStatusColor(auth.expireDate)
                          )}
                        >
                          {expired && <AlertTriangle className="w-3.5 h-3.5" />}
                          {expiringSoon && !expired && <AlertTriangle className="w-3.5 h-3.5" />}
                          <span className={cn(
                            'px-2 py-0.5 rounded text-xs font-medium',
                            getExpireStatusColor(auth.expireDate)
                          )}>
                            {auth.expireDate ? formatDateOnly(auth.expireDate) : '长期有效'}
                          </span>
                          {expired && <span className="text-xs">(已过期)</span>}
                          {expiringSoon && !expired && <span className="text-xs">(即将到期)</span>}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {expired ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            已过期
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            有效
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center space-x-2">
                          <button
                            onClick={() => openEditModal(auth)}
                            className="p-1.5 text-gray-500 hover:text-[#B23A48] hover:bg-[#FBF5E6] rounded transition-colors"
                            title="编辑"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(auth.id)}
                            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {editingAuth ? '编辑授权' : '新增授权'}
              </h3>
              <button
                onClick={closeModal}
                className="p-1 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    选择资料 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.materialId || ''}
                    onChange={(e) => setFormData({ ...formData, materialId: e.target.value ? parseInt(e.target.value) : null })}
                    className={cn(
                      'w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white',
                      formErrors.materialId ? 'border-red-500' : 'border-[#D4C5A9]'
                    )}
                  >
                    <option value="">请选择资料</option>
                    {materials.map((material) => (
                      <option key={material.id} value={material.id}>
                        {material.title} ({MaterialTypeLabels[material.type]})
                      </option>
                    ))}
                  </select>
                  {formErrors.materialId && (
                    <p className="mt-1 text-sm text-red-500">{formErrors.materialId}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    授权范围 <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {SCOPE_OPTIONS.map((scope) => (
                      <label
                        key={scope}
                        className={cn(
                          'flex items-center justify-center p-3 border rounded-lg cursor-pointer transition-all',
                          formData.scope === scope
                            ? 'border-[#B23A48] bg-[#FBF5E6]'
                            : 'border-[#D4C5A9] hover:border-[#B23A48]/50'
                        )}
                      >
                        <input
                          type="radio"
                          name="scope"
                          value={scope}
                          checked={formData.scope === scope}
                          onChange={(e) => setFormData({ ...formData, scope: e.target.value as AuthScope })}
                          className="sr-only"
                        />
                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                            getAuthScopeColor(scope)
                          )}
                        >
                          {AuthScopeLabels[scope]}
                        </span>
                      </label>
                    ))}
                  </div>
                  {formErrors.scope && (
                    <p className="mt-1 text-sm text-red-500">{formErrors.scope}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    使用限制 <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.restrictions}
                    onChange={(e) => setFormData({ ...formData, restrictions: e.target.value })}
                    rows={3}
                    placeholder="请详细描述使用限制条件..."
                    className={cn(
                      'w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white resize-none',
                      formErrors.restrictions ? 'border-red-500' : 'border-[#D4C5A9]'
                    )}
                  />
                  {formErrors.restrictions && (
                    <p className="mt-1 text-sm text-red-500">{formErrors.restrictions}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      授权方 <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.grantedBy || ''}
                      onChange={(e) => setFormData({ ...formData, grantedBy: e.target.value ? parseInt(e.target.value) : null })}
                      className={cn(
                        'w-full px-3 py-2.5 border rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white',
                        formErrors.grantedBy ? 'border-red-500' : 'border-[#D4C5A9]'
                      )}
                    >
                      <option value="">请选择授权方</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                    {formErrors.grantedBy && (
                      <p className="mt-1 text-sm text-red-500">{formErrors.grantedBy}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      到期日期
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={formData.expireDate}
                        onChange={(e) => setFormData({ ...formData, expireDate: e.target.value })}
                        className="w-full px-3 py-2.5 border border-[#D4C5A9] rounded-md focus:outline-none focus:ring-2 focus:ring-[#B23A48]/20 focus:border-[#B23A48] bg-white"
                      />
                      <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">不填则为长期有效</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    授权文件
                  </label>
                  <div className="border-2 border-dashed border-[#D4C5A9] rounded-lg p-6 text-center hover:border-[#B23A48]/50 transition-colors">
                    <input
                      type="file"
                      onChange={(e) => setFormData({ ...formData, authFile: e.target.files?.[0] || null })}
                      className="hidden"
                      id="authFile"
                    />
                    <label
                      htmlFor="authFile"
                      className="cursor-pointer flex flex-col items-center"
                    >
                      <Upload className="w-8 h-8 text-gray-400 mb-2" />
                      <span className="text-sm text-gray-600">
                        {formData.authFile ? formData.authFile.name : '点击上传授权文件'}
                      </span>
                      <span className="text-xs text-gray-400 mt-1">支持 PDF、JPG、PNG 格式</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-[#D4C5A9] px-6 py-4 bg-gray-50 flex items-center justify-end space-x-3">
              <button
                onClick={closeModal}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center space-x-2 px-6 py-2 bg-[#B23A48] text-white rounded-md hover:bg-[#8B2500] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>保存中...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{editingAuth ? '保存修改' : '创建授权'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuthorizationsPage;

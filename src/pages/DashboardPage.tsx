import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Upload,
  Library,
  Edit3,
  FileCheck,
  History,
  Shield,
  Clock,
  CheckCircle,
  AlertCircle,
  FolderOpen,
  Plus,
  ArrowRight,
  User,
  Calendar,
  FileText,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { materialAPI, chapterAPI, reviewAPI, versionAPI } from '../api';
import StatusBadge from '../components/StatusBadge';
import { cn, hasPermission, formatDateOnly, MaterialTypeLabels } from '../utils';
import type {
  Material,
  Chapter,
  ReviewRecord,
  VersionSnapshot,
  UserRole,
} from '../../shared/types';

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color, bgColor }) => (
  <div className="bg-white rounded-xl shadow-sm border border-[#D4C5A9] p-6 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500 mb-1">{title}</p>
        <p className="text-3xl font-bold text-[#2C1810]">{value}</p>
      </div>
      <div className={cn('w-14 h-14 rounded-full flex items-center justify-center', bgColor)}>
        <div className={color}>{icon}</div>
      </div>
    </div>
  </div>
);

interface QuickActionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
}

const QuickAction: React.FC<QuickActionProps> = ({ title, description, icon, onClick }) => (
  <button
    onClick={onClick}
    className="bg-white rounded-xl shadow-sm border border-[#D4C5A9] p-5 text-left hover:shadow-md hover:border-[#B23A48] transition-all group"
  >
    <div className="flex items-start space-x-4">
      <div className="w-12 h-12 rounded-lg bg-[#FBF5E6] flex items-center justify-center group-hover:bg-[#B23A48] transition-colors">
        <div className="text-[#B23A48] group-hover:text-white transition-colors">{icon}</div>
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-[#2C1810] group-hover:text-[#B23A48] transition-colors">
          {title}
        </h3>
        <p className="text-sm text-gray-500 mt-1">{description}</p>
      </div>
      <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-[#B23A48] transition-colors" />
    </div>
  </button>
);

const DashboardPage: React.FC = () => {
  const { user } = useAppStore();
  const navigate = useNavigate();

  const [materials, setMaterials] = useState<Material[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [versions, setVersions] = useState<VersionSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [materialsRes, chaptersRes, reviewsRes, versionsRes] = await Promise.all([
          materialAPI.list(),
          chapterAPI.list(),
          reviewAPI.list({ status: 'pending' }),
          versionAPI.list(),
        ]);
        setMaterials(materialsRes.data || materialsRes || []);
        setChapters(chaptersRes.data || chaptersRes || []);
        setReviews(reviewsRes.data || reviewsRes || []);
        setVersions(versionsRes.data || versionsRes || []);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const stats = [
    {
      title: '资料总数',
      value: materials.length,
      icon: <Library className="w-7 h-7" />,
      color: 'text-[#B23A48]',
      bgColor: 'bg-[#FBF5E6]',
    },
    {
      title: '待审核资料',
      value: materials.filter((m) => m.status === 'pending_review').length,
      icon: <Clock className="w-7 h-7" />,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
    },
    {
      title: '已通过资料',
      value: materials.filter((m) => m.status === 'adopted').length,
      icon: <CheckCircle className="w-7 h-7" />,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: '章节总数',
      value: chapters.length,
      icon: <FolderOpen className="w-7 h-7" />,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
  ];

  const recentMaterials = [...materials]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const pendingReviews = [...reviews]
    .filter((r) => r.status === 'pending')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const recentVersions = [...versions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const quickActions: {
    title: string;
    description: string;
    icon: React.ReactNode;
    path: string;
    roles: UserRole[];
  }[] = [
    {
      title: '投稿资料',
      description: '上传新的地方志资料',
      icon: <Plus className="w-6 h-6" />,
      path: '/submit',
      roles: ['contributor', 'compiler', 'admin'],
    },
    {
      title: '资料管理',
      description: '查看和管理所有资料',
      icon: <Library className="w-6 h-6" />,
      path: '/materials',
      roles: ['contributor', 'compiler', 'expert', 'admin'],
    },
    {
      title: '编纂工作台',
      description: '编辑和管理章节内容',
      icon: <Edit3 className="w-6 h-6" />,
      path: '/compiler',
      roles: ['compiler', 'admin'],
    },
    {
      title: '审稿中心',
      description: '审核待处理的稿件',
      icon: <FileCheck className="w-6 h-6" />,
      path: '/review',
      roles: ['expert', 'admin'],
    },
    {
      title: '版本历史',
      description: '查看章节版本变更记录',
      icon: <History className="w-6 h-6" />,
      path: '/versions',
      roles: ['compiler', 'expert', 'admin'],
    },
    {
      title: '授权管理',
      description: '管理资料使用授权',
      icon: <Shield className="w-6 h-6" />,
      path: '/authorizations',
      roles: ['admin'],
    },
  ];

  const filteredActions = quickActions.filter((action) =>
    hasPermission(user?.role, action.roles)
  );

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
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-white to-[#FBF5E6] rounded-2xl p-8 border border-[#D4C5A9] shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-[#B23A48] flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#2C1810]">
                  欢迎回来，{user?.name}
                </h1>
                <p className="text-sm text-gray-500">
                  {user?.role === 'admin' && '系统管理员'}
                  {user?.role === 'compiler' && '地方志编纂员'}
                  {user?.role === 'expert' && '审稿专家'}
                  {user?.role === 'contributor' && '资料投稿人'}
                </p>
              </div>
            </div>
            <p className="text-gray-600 mt-2">
              今天是 {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
            </p>
          </div>
          <div className="hidden md:flex items-center space-x-2">
            <BookOpen className="w-20 h-20 text-[#D4C5A9] opacity-50" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      <div>
        <h2 className="text-xl font-bold text-[#2C1810] mb-4 flex items-center">
          <span className="w-1 h-6 bg-[#B23A48] rounded mr-3"></span>
          快捷入口
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredActions.map((action, index) => (
            <QuickAction
              key={index}
              title={action.title}
              description={action.description}
              icon={action.icon}
              onClick={() => navigate(action.path)}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-sm border border-[#D4C5A9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#D4C5A9] bg-[#FBF5E6]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#2C1810] flex items-center">
                <FileText className="w-5 h-5 mr-2 text-[#B23A48]" />
                最近投稿
              </h2>
              <button
                onClick={() => navigate('/materials')}
                className="text-sm text-[#B23A48] hover:underline flex items-center"
              >
                查看全部 <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
          <div className="divide-y divide-[#F0E6D3]">
            {recentMaterials.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Library className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>暂无投稿记录</p>
              </div>
            ) : (
              recentMaterials.map((material) => (
                <div
                  key={material.id}
                  className="px-6 py-4 hover:bg-[#FBF5E6] transition-colors cursor-pointer"
                  onClick={() => navigate(`/materials/${material.id}`)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-[#2C1810] truncate">{material.title}</h3>
                      <div className="flex items-center space-x-3 mt-1 text-sm text-gray-500">
                        <span className="flex items-center">
                          <Calendar className="w-3.5 h-3.5 mr-1" />
                          {formatDateOnly(material.createdAt)}
                        </span>
                        <span>{MaterialTypeLabels[material.type] || material.type}</span>
                      </div>
                    </div>
                    <StatusBadge status={material.status} type="material" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-[#D4C5A9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#D4C5A9] bg-[#FBF5E6]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#2C1810] flex items-center">
                <AlertCircle className="w-5 h-5 mr-2 text-amber-600" />
                待审稿
              </h2>
              <button
                onClick={() => navigate('/review')}
                className="text-sm text-[#B23A48] hover:underline flex items-center"
              >
                查看全部 <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
          <div className="divide-y divide-[#F0E6D3]">
            {pendingReviews.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>暂无待审稿</p>
              </div>
            ) : (
              pendingReviews.map((review) => (
                <div
                  key={review.id}
                  className="px-6 py-4 hover:bg-[#FBF5E6] transition-colors cursor-pointer"
                  onClick={() => navigate(`/review/${review.id}`)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-[#2C1810] truncate">
                        章节 #{review.chapterId} 审稿
                      </h3>
                      <div className="flex items-center space-x-3 mt-1 text-sm text-gray-500">
                        <span className="flex items-center">
                          <User className="w-3.5 h-3.5 mr-1" />
                          {review.reviewer?.name || '未指定'}
                        </span>
                        <span className="flex items-center">
                          <Calendar className="w-3.5 h-3.5 mr-1" />
                          {formatDateOnly(review.createdAt)}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={review.status} type="review" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-[#D4C5A9] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D4C5A9] bg-[#FBF5E6]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#2C1810] flex items-center">
              <History className="w-5 h-5 mr-2 text-blue-600" />
              最近版本更新
            </h2>
            <button
              onClick={() => navigate('/versions')}
              className="text-sm text-[#B23A48] hover:underline flex items-center"
            >
              查看全部 <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
        <div className="divide-y divide-[#F0E6D3]">
          {recentVersions.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <History className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>暂无版本更新记录</p>
            </div>
          ) : (
            recentVersions.map((version) => (
              <div
                key={version.id}
                className="px-6 py-4 hover:bg-[#FBF5E6] transition-colors cursor-pointer"
                onClick={() => navigate(`/versions/${version.id}`)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-medium text-[#2C1810] truncate">{version.title}</h3>
                      <span className="text-xs bg-[#B23A48]/10 text-[#B23A48] px-2 py-0.5 rounded">
                        v{version.versionNumber}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-1">{version.changeLog}</p>
                    <div className="flex items-center space-x-3 mt-2 text-sm text-gray-500">
                      <span className="flex items-center">
                        <User className="w-3.5 h-3.5 mr-1" />
                        {version.creator?.name || '未知'}
                      </span>
                      <span className="flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1" />
                        {formatDateOnly(version.createdAt)}
                      </span>
                      <span>章节 #{version.chapterId}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

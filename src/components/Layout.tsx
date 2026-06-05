import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Upload,
  Library,
  Edit3,
  FileCheck,
  History,
  Shield,
  LogOut,
  User,
} from 'lucide-react';
import { useAppStore } from '../store';
import { cn, hasPermission } from '../utils';
import { UserRole } from '../../shared/types';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', label: '首页', icon: BookOpen, roles: ['contributor', 'compiler', 'expert', 'admin'] as UserRole[] },
    { path: '/submit', label: '投稿', icon: Upload, roles: ['contributor', 'compiler', 'admin'] as UserRole[] },
    { path: '/materials', label: '资料库', icon: Library, roles: ['contributor', 'compiler', 'expert', 'admin'] as UserRole[] },
    { path: '/compiler', label: '编纂工作台', icon: Edit3, roles: ['compiler', 'admin'] as UserRole[] },
    { path: '/review', label: '审稿', icon: FileCheck, roles: ['expert', 'admin'] as UserRole[] },
    { path: '/versions', label: '版本历史', icon: History, roles: ['compiler', 'expert', 'admin'] as UserRole[] },
    { path: '/authorizations', label: '授权管理', icon: Shield, roles: ['admin'] as UserRole[] },
  ];

  const filteredNavItems = navItems.filter((item) => hasPermission(user?.role, item.roles));

  return (
    <div className="min-h-screen bg-[#F5F0E6]">
      <header className="bg-gradient-to-r from-[#8B2500] to-[#B23A48] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <BookOpen className="w-8 h-8" />
              <div>
                <h1 className="text-2xl font-bold tracking-wider">地方志资料征集平台</h1>
                <p className="text-xs text-amber-100 opacity-80">Local Chronicles Collection System</p>
              </div>
            </div>
            {user && (
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2 text-sm">
                  <User className="w-4 h-4" />
                  <span>{user.name}</span>
                  <span className="bg-amber-600 px-2 py-0.5 rounded text-xs">
                    {user.role === 'admin' && '管理员'}
                    {user.role === 'compiler' && '编纂员'}
                    {user.role === 'expert' && '专家'}
                    {user.role === 'contributor' && '投稿人'}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="text-sm">退出</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {user && (
        <nav className="bg-white shadow-sm border-b border-[#D4C5A9]">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex space-x-1">
              {filteredNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path ||
                  (item.path !== '/' && location.pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      'flex items-center space-x-2 px-4 py-3 text-sm font-medium transition-all border-b-2',
                      isActive
                        ? 'text-[#B23A48] border-[#B23A48] bg-[#FBF5E6]'
                        : 'text-gray-600 border-transparent hover:text-[#B23A48] hover:bg-gray-50'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6">
        {children}
      </main>

      <footer className="bg-[#2C1810] text-gray-400 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm">
          <p>© 2024 地方志编纂委员会 版权所有</p>
          <p className="mt-1 text-xs">以史为鉴 · 存史资政 · 教化育人</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;

import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { UserRole, MaterialStatus, ChapterStatus, ReviewStatus } from '../../shared/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function hasPermission(userRole?: UserRole, allowedRoles?: UserRole[]): boolean {
  if (!userRole) return false;
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(userRole);
}

export function formatDate(dateString: string): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(dateString: string): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatDateTime(dateString: string): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MaterialStatusLabels: Record<MaterialStatus, string> = {
  draft: '草稿',
  pending_review: '待初审',
  pending_compile: '待编纂',
  adopted: '已采用',
  rejected: '已退回',
  restricted: '受限使用',
};

export const MaterialStatusColors: Record<MaterialStatus, string> = {
  draft: 'bg-gray-100 text-gray-800',
  pending_review: 'bg-yellow-100 text-yellow-800',
  pending_compile: 'bg-blue-100 text-blue-800',
  adopted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  restricted: 'bg-purple-100 text-purple-800',
};

export const ChapterStatusLabels: Record<ChapterStatus, string> = {
  draft: '草稿',
  pending_review: '待审稿',
  reviewing: '审稿中',
  approved: '已发布',
  rejected: '已退回',
};

export const ChapterStatusColors: Record<ChapterStatus, string> = {
  draft: 'bg-gray-100 text-gray-800',
  pending_review: 'bg-yellow-100 text-yellow-800',
  reviewing: 'bg-blue-100 text-blue-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export const ReviewStatusLabels: Record<ReviewStatus, string> = {
  pending: '待处理',
  approved: '通过',
  rejected: '退回',
  need_more: '需要补证',
};

export const ReviewStatusColors: Record<ReviewStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  need_more: 'bg-orange-100 text-orange-800',
};

export const MaterialTypeLabels: Record<string, string> = {
  photo: '老照片',
  oral: '口述文本',
  genealogy: '族谱摘录',
  placename: '地名变迁',
  other: '其他',
};

export const AuthScopeLabels: Record<string, string> = {
  public: '公开使用',
  internal: '内部使用',
  restricted: '受限使用',
  research: '学术研究',
};

export const UserRoleLabels: Record<UserRole, string> = {
  contributor: '投稿人',
  compiler: '编纂员',
  expert: '专家',
  admin: '管理员',
};

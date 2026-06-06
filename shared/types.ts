export type UserRole = 'contributor' | 'compiler' | 'expert' | 'admin';

export type MaterialStatus = 'draft' | 'pending_review' | 'pending_compile' | 'adopted' | 'rejected' | 'restricted';

export type MaterialType = 'photo' | 'oral' | 'genealogy' | 'placename' | 'other';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'need_more';

export type ChapterStatus = 'draft' | 'pending_review' | 'reviewing' | 'approved' | 'rejected';

export type AuthScope = 'full' | 'internal' | 'limited';

export interface User {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  email: string;
  phone?: string;
  createdAt: string;
}

export interface Attachment {
  id: number;
  materialId: number;
  filename: string;
  originalName: string;
  mimetype: string;
  size: number;
  path: string;
}

export interface Material {
  id: number;
  title: string;
  type: MaterialType;
  era: string;
  location: string;
  town?: string;
  source: string;
  description: string;
  tags?: string;
  status: MaterialStatus;
  contributorId: number;
  authScope: AuthScope;
  authExpireDate?: string;
  attachments?: Attachment[];
  contributor?: { name: string };
  createdAt: string;
  updatedAt: string;
}

export interface Chapter {
  id: number;
  title: string;
  content: string;
  parentId?: number;
  order: number;
  status: ChapterStatus;
  compilerId: number;
  currentVersionId?: number;
  compiler?: { name: string };
  children?: Chapter[];
  createdAt: string;
  updatedAt: string;
}

export interface Citation {
  id: number;
  chapterId: number;
  materialId: number;
  excerpt: string;
  locationInChapter: string;
  createdBy: number;
  material?: {
    id: number;
    title: string;
    authScope: AuthScope;
    source: string;
  };
  createdAt: string;
}

export interface Annotation {
  id: string;
  text: string;
  comment: string;
  startOffset: number;
  endOffset: number;
}

export interface ReviewRecord {
  id: number;
  chapterId: number;
  reviewerId: number;
  status: ReviewStatus;
  comments: string;
  annotations?: string;
  reviewer?: { name: string };
  createdAt: string;
}

export interface VersionSnapshot {
  id: number;
  chapterId: number;
  versionNumber: string;
  title: string;
  content: string;
  createdBy: number;
  reviewRecordId?: number;
  changeLog: string;
  creator?: { name: string };
  review?: ReviewRecord;
  createdAt: string;
}

export interface Authorization {
  id: number;
  materialId: number;
  scope: AuthScope;
  grantedBy: number;
  grantedTo?: number;
  expireDate?: string;
  restrictions: string;
  material?: {
    id: number;
    title: string;
    contributorId: number;
  };
  granter?: { name: string };
  grantee?: { name: string };
  createdAt: string;
}

export interface MaterialStatusHistory {
  id: number;
  materialId: number;
  oldStatus?: MaterialStatus;
  newStatus: MaterialStatus;
  operatorId: number;
  comments?: string;
  operator?: { name: string; role: UserRole };
  createdAt: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  name: string;
  email: string;
  phone?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface MaterialCreateRequest {
  title: string;
  type?: MaterialType;
  era?: string;
  location?: string;
  town?: string;
  source?: string;
  description?: string;
  tags?: string;
  status?: MaterialStatus;
  authScope?: AuthScope;
  authExpireDate?: string;
}

export interface ChapterCreateRequest {
  title: string;
  parentId?: number;
  order?: number;
}

export interface ChapterUpdateRequest {
  title?: string;
  content?: string;
  parentId?: number;
  order?: number;
}

export interface CitationCreateRequest {
  chapterId: number;
  materialId: number;
  excerpt: string;
  locationInChapter: string;
}

export interface ReviewCreateRequest {
  chapterId: number;
  status: ReviewStatus;
  comments: string;
  annotations?: Annotation[];
}

export interface AuthCreateRequest {
  materialId: number;
  scope: AuthScope;
  grantedTo?: number;
  expireDate?: string;
  restrictions: string;
}

export const MaterialTypeLabels: Record<MaterialType, string> = {
  photo: '老照片',
  oral: '口述文本',
  genealogy: '族谱摘录',
  placename: '地名变迁',
  other: '其他资料',
};

export const MaterialStatusLabels: Record<MaterialStatus, string> = {
  draft: '草稿',
  pending_review: '待初审',
  pending_compile: '待编纂',
  adopted: '已采用',
  rejected: '已退回',
  restricted: '受限使用',
};

export const ReviewStatusLabels: Record<ReviewStatus, string> = {
  pending: '待审',
  approved: '通过',
  rejected: '退回',
  need_more: '要求补证',
};

export const AuthScopeLabels: Record<AuthScope, string> = {
  full: '完全授权',
  internal: '内部使用',
  limited: '受限使用',
};

export const UserRoleLabels: Record<UserRole, string> = {
  contributor: '投稿人',
  compiler: '编纂员',
  expert: '专家',
  admin: '管理员',
};

export const MaterialStatusColors: Record<MaterialStatus, string> = {
  draft: 'bg-gray-100 text-gray-800',
  pending_review: 'bg-yellow-100 text-yellow-800',
  pending_compile: 'bg-blue-100 text-blue-800',
  adopted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  restricted: 'bg-purple-100 text-purple-800',
};

export const ReviewStatusColors: Record<ReviewStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  need_more: 'bg-orange-100 text-orange-800',
};

export const AuthScopeColors: Record<AuthScope, string> = {
  full: 'bg-green-100 text-green-800',
  internal: 'bg-blue-100 text-blue-800',
  limited: 'bg-orange-100 text-orange-800',
};

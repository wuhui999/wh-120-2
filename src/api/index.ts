import axios from 'axios';
import type {
  Material,
  Chapter,
  Authorization,
  User,
  MaterialStatus,
  MaterialType,
  ReviewStatus,
  MaterialStatusHistory,
} from '../../shared/types';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }).then((res) => res.data),
  register: (data: { username: string; password: string; name: string; phone: string }) =>
    api.post('/auth/register', data).then((res) => res.data),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  getCurrentUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
  setAuth: (data: { token: string; user: User }) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  },
};

export const materialAPI = {
  list: (params?: {
    town?: string;
    decade?: string;
    topic?: string;
    status?: MaterialStatus;
    type?: MaterialType;
    contributorId?: number;
  }) => api.get('/materials', { params }).then((res) => res.data),
  get: (id: number) => api.get(`/materials/${id}`).then((res) => res.data),
  create: (data: FormData) =>
    api.post('/materials', data, { headers: { 'Content-Type': 'multipart/form-data' } }).then((res) => res.data),
  update: (id: number, data: Partial<Material>) =>
    api.put(`/materials/${id}`, data).then((res) => res.data),
  updateStatus: (id: number, status: MaterialStatus, comments?: string) =>
    api.patch(`/materials/${id}/status`, { status, comments }).then((res) => res.data),
  delete: (id: number) => api.delete(`/materials/${id}`).then((res) => res.data),
};

export const materialStatusHistoryAPI = {
  getByMaterialId: (materialId: number) =>
    api.get(`/material-status-history/material/${materialId}`).then((res) => res.data as MaterialStatusHistory[]),
  getMyHistory: () =>
    api.get('/material-status-history/my').then((res) => res.data as MaterialStatusHistory[]),
};

export const chapterAPI = {
  list: (params?: { tree?: boolean; status?: string }) =>
    api.get('/chapters', { params }).then((res) => res.data),
  get: (id: number) => api.get(`/chapters/${id}`).then((res) => res.data),
  create: (data: Partial<Chapter>) => api.post('/chapters', data).then((res) => res.data),
  update: (id: number, data: Partial<Chapter>) =>
    api.put(`/chapters/${id}`, data).then((res) => res.data),
  submitForReview: (id: number) =>
    api.post(`/chapters/${id}/submit`).then((res) => res.data),
  delete: (id: number) => api.delete(`/chapters/${id}`).then((res) => res.data),
};

export const citationAPI = {
  list: (params?: { chapterId?: number; materialId?: number }) =>
    api.get('/citations', { params }).then((res) => res.data),
  create: (data: { chapterId: number; materialId: number; excerpt: string }) =>
    api.post('/citations', data).then((res) => res.data),
  delete: (id: number) => api.delete(`/citations/${id}`).then((res) => res.data),
};

export const reviewAPI = {
  list: (params?: { chapterId?: number; status?: string }) =>
    api.get('/reviews', { params }).then((res) => res.data),
  create: (data: {
    chapterId: number;
    status: ReviewStatus;
    comments: string;
    annotations?: string;
  }) => api.post('/reviews', data).then((res) => res.data),
  get: (id: number) => api.get(`/reviews/${id}`).then((res) => res.data),
};

export const versionAPI = {
  list: (chapterId?: number) =>
    api.get('/versions', { params: { chapterId } }).then((res) => res.data),
  get: (id: number) => api.get(`/versions/${id}`).then((res) => res.data),
  compare: (oldId: number, newId: number) =>
    api.get(`/versions/compare/${oldId}/${newId}`).then((res) => res.data),
  publish: (chapterId: number) =>
    api.post(`/versions/publish/${chapterId}`).then((res) => res.data),
};

export const authorizationAPI = {
  list: (params?: { materialId?: number; scope?: string; expiring?: boolean }) =>
    api.get('/authorizations', { params }).then((res) => res.data),
  get: (id: number) => api.get(`/authorizations/${id}`).then((res) => res.data),
  create: (data: Partial<Authorization>) =>
    api.post('/authorizations', data).then((res) => res.data),
  update: (id: number, data: Partial<Authorization>) =>
    api.put(`/authorizations/${id}`, data).then((res) => res.data),
  delete: (id: number) => api.delete(`/authorizations/${id}`).then((res) => res.data),
};

export const userAPI = {
  list: () => api.get('/users').then((res) => res.data),
  get: (id: number) => api.get(`/users/${id}`).then((res) => res.data),
  create: (data: Partial<User>) => api.post('/users', data).then((res) => res.data),
  update: (id: number, data: Partial<User>) =>
    api.put(`/users/${id}`, data).then((res) => res.data),
  delete: (id: number) => api.delete(`/users/${id}`).then((res) => res.data),
};

export default api;

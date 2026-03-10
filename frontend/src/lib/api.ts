// API Client for VTT English Learning Platform
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

const API_BASE_URL = '/api'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor - add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token')
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

// Types
export interface User {
  id: number
  email: string
  username: string
  avatar: string | null
  role: 'ADMIN' | 'MEMBER'
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'BANNED'
  approvedAt: string | null
  expiresAt: string | null
  createdAt: string
  lastLoginAt: string | null
  _count?: {
    wordFavorites: number
    sentenceFavorites: number
  }
}

export interface Video {
  id: number
  title: string
  description: string | null
  coverUrl: string | null
  durationMs: number
  isFree: boolean
  viewCount: number
  category: { id: number; name: string } | null
  difficulty: { id: number; name: string; level: number } | null
  createdAt: string
}

export interface Word {
  id: number
  text: string
  lemma: string | null
  start: number
  end: number
  charStart: number
  charEnd: number
  isFavorited: boolean
}

export interface Sentence {
  id: number
  sequence: number
  start: number
  end: number
  textEn: string
  textZh: string | null
  isFavorited: boolean
  words: Word[]
}

export interface VideoDetail extends Video {
  videoPath: string
  sentences: Sentence[]
  progress: { currentTime: number } | null
}

export interface DictionaryEntry {
  id: number
  word: string
  lemma: string | null
  phonetic: string | null
  definitions: Array<{ pos: string; meaning: string }> | null
}

export interface WordFavorite {
  id: number
  word: string
  lemma: string | null
  phonetic: string | null
  definitions: Array<{ pos: string; meaning: string }> | null
  sourceText: string | null
  createdAt: string
}

export interface SentenceFavorite {
  id: number
  textEn: string
  textZh: string | null
  videoId: number
  videoTitle: string | null
  sentenceId: number
  startTime: number | null
  endTime: number | null
  createdAt: string
}

// Auth API
export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    apiClient.post<{ status: string; message: string; data: { id: number; email: string } }>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<{ status: string; data: { user: User; token: string } }>('/auth/login', data),

  getProfile: () =>
    apiClient.get<{ status: string; data: User }>('/auth/profile'),
}

// Video API
export const videoApi = {
  getList: (params?: {
    page?: number
    pageSize?: number
    categoryId?: number
    difficultyId?: number
    isFree?: boolean
    search?: string
  }) =>
    apiClient.get<{
      status: string
      data: {
        list: Video[]
        pagination: { page: number; pageSize: number; total: number; totalPages: number }
      }
    }>('/videos', { params }),

  getDetail: (id: number) =>
    apiClient.get<{ status: string; data: VideoDetail }>(`/videos/${id}`),

  saveProgress: (videoId: number, currentTime: number) =>
    apiClient.post(`/videos/${videoId}/progress`, { currentTime }),

  getProgress: (videoId: number) =>
    apiClient.get<{ status: string; data: { currentTime: number } }>(`/videos/${videoId}/progress`),
}

// Dictionary API
export const dictionaryApi = {
  lookup: (word: string) =>
    apiClient.post<{ status: string; data: DictionaryEntry | null; message?: string }>('/dictionary/lookup', { word }),

  // Word favorites
  addWordFavorite: (data: { word: string; lemma?: string; sourceText?: string; videoId?: number; sentenceId?: number }) =>
    apiClient.post<{ status: string; message: string; data: WordFavorite }>('/dictionary/favorites/words', data),

  getWordFavorites: (params?: { page?: number; pageSize?: number; sortBy?: string; sortOrder?: string; search?: string }) =>
    apiClient.get<{
      status: string
      data: {
        list: WordFavorite[]
        pagination: { page: number; pageSize: number; total: number; totalPages: number }
      }
    }>('/dictionary/favorites/words', { params }),

  removeWordFavorite: (id: number) =>
    apiClient.delete(`/dictionary/favorites/words/${id}`),

  exportWordFavorites: () =>
    apiClient.get('/dictionary/favorites/export', { responseType: 'blob' }),

  // Sentence favorites
  addSentenceFavorite: (sentenceId: number) =>
    apiClient.post<{ status: string; message: string; data: SentenceFavorite }>('/dictionary/favorites/sentences', { sentenceId }),

  getSentenceFavorites: (params?: { page?: number; pageSize?: number; search?: string }) =>
    apiClient.get<{
      status: string
      data: {
        list: SentenceFavorite[]
        pagination: { page: number; pageSize: number; total: number; totalPages: number }
      }
    }>('/dictionary/favorites/sentences', { params }),

  removeSentenceFavorite: (id: number) =>
    apiClient.delete(`/dictionary/favorites/sentences/${id}`),

  exportSentenceFavorites: () =>
    apiClient.get('/dictionary/favorites/sentences/export', { responseType: 'blob' }),
}

// Admin API
export const adminApi = {
  getDashboard: () =>
    apiClient.get<{
      status: string
      data: {
        totalUsers: number
        pendingUsers: number
        totalVideos: number
        totalDictionaryWords: number
      }
    }>('/admin/dashboard'),

  // Users
  getUsers: (params?: { page?: number; pageSize?: number; status?: string; search?: string }) =>
    apiClient.get('/admin/users', { params }),

  approveUser: (userId: number, validityMonths: number) =>
    apiClient.post(`/admin/users/${userId}/approve`, { validityMonths }),

  rejectUser: (userId: number) =>
    apiClient.post(`/admin/users/${userId}/reject`),

  banUser: (userId: number) =>
    apiClient.post(`/admin/users/${userId}/ban`),

  unbanUser: (userId: number) =>
    apiClient.post(`/admin/users/${userId}/unban`),

  // Categories
  getCategories: () =>
    apiClient.get('/admin/categories'),

  createCategory: (data: { name: string; slug: string; sortOrder?: number }) =>
    apiClient.post('/admin/categories', data),

  updateCategory: (id: number, data: { name?: string; slug?: string; sortOrder?: number }) =>
    apiClient.put(`/admin/categories/${id}`, data),

  deleteCategory: (id: number) =>
    apiClient.delete(`/admin/categories/${id}`),

  // Difficulties
  getDifficulties: () =>
    apiClient.get('/admin/difficulties'),

  createDifficulty: (data: { name: string; slug: string; level: number }) =>
    apiClient.post('/admin/difficulties', data),

  deleteDifficulty: (id: number) =>
    apiClient.delete(`/admin/difficulties/${id}`),

  // Videos
  getVideos: (params?: { page?: number; pageSize?: number }) =>
    apiClient.get('/admin/videos', { params }),

  // Config
  getConfig: () =>
    apiClient.get<{ status: string; data: Record<string, string> }>('/admin/config'),

  updateConfig: (data: Record<string, string>) =>
    apiClient.put('/admin/config', data),

  // Dictionary
  getDictionary: (params?: { page?: number; pageSize?: number; search?: string }) =>
    apiClient.get('/admin/dictionary', { params }),
}

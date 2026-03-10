// Admin Types
import { z } from 'zod'

// 用户审核
export const approveUserSchema = z.object({
  validityMonths: z.number().int().min(1).max(48), // 有效期月数
})

export type ApproveUserInput = z.infer<typeof approveUserSchema>

export const rejectUserSchema = z.object({
  reason: z.string().max(500).optional(),
})

export type RejectUserInput = z.infer<typeof rejectUserSchema>

// 分类管理
export const createCategorySchema = z.object({
  name: z.string().min(1).max(50),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/, 'slug只能包含小写字母、数字和连字符'),
  sortOrder: z.number().int().default(0),
})

export type CreateCategoryInput = z.infer<typeof createCategorySchema>

export const updateCategorySchema = createCategorySchema.partial()

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>

// 难度标签管理
export const createDifficultySchema = z.object({
  name: z.string().min(1).max(50),
  slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  level: z.number().int().min(1).max(10),
})

export type CreateDifficultyInput = z.infer<typeof createDifficultySchema>

// 系统配置
export const updateConfigSchema = z.object({
  siteName: z.string().max(100).optional(),
  siteLogo: z.string().url().optional(),
  copyright: z.string().max(500).optional(),
  storageType: z.enum(['local', 'oss']).optional(),
  videoPath: z.string().max(500).optional(),
  maxFileSize: z.number().int().min(1).optional(),
  ossAccessKeyId: z.string().optional(),
  ossAccessKeySecret: z.string().optional(),
  ossBucket: z.string().optional(),
  ossEndpoint: z.string().optional(),
  ossDomain: z.string().url().optional(),
})

export type UpdateConfigInput = z.infer<typeof updateConfigSchema>

// 仪表盘数据
export const dashboardStatsSchema = z.object({
  totalUsers: z.number(),
  pendingUsers: z.number(),
  totalVideos: z.number(),
  totalDictionaryWords: z.number(),
})

export type DashboardStats = z.infer<typeof dashboardStatsSchema>

// 用户列表查询
export const userListQuerySchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'BANNED']).optional(),
  search: z.string().max(100).optional(),
})

export type UserListQuery = z.infer<typeof userListQuerySchema>

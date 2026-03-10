// Authentication Types
import { z } from 'zod'

// 用户状态枚举
export const UserStatusEnum = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'BANNED'])
export const UserRoleEnum = z.enum(['ADMIN', 'MEMBER'])

// 注册请求
export const registerSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  username: z.string().min(3, '用户名至少3个字符').max(20, '用户名最多20个字符'),
  password: z.string().min(6, '密码至少6个字符').max(50, '密码最多50个字符'),
})

export type RegisterInput = z.infer<typeof registerSchema>

// 登录请求
export const loginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '请输入密码'),
})

export type LoginInput = z.infer<typeof loginSchema>

// 用户信息响应
export const userResponseSchema = z.object({
  id: z.number(),
  email: z.string(),
  username: z.string(),
  avatar: z.string().nullable(),
  role: UserRoleEnum,
  status: UserStatusEnum,
  approvedAt: z.date().nullable(),
  expiresAt: z.date().nullable(),
  createdAt: z.date(),
  lastLoginAt: z.date().nullable(),
})

export type UserResponse = z.infer<typeof userResponseSchema>

// 登录响应
export const loginResponseSchema = z.object({
  user: userResponseSchema,
  token: z.string(),
})

export type LoginResponse = z.infer<typeof loginResponseSchema>

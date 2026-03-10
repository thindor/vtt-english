// Authentication Module
import { Router, Request, Response, NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { registerSchema, loginSchema, RegisterInput, LoginInput } from '../types/auth.types'

const router = Router()

const JWT_SECRET = process.env.JWT_SECRET || 'vtt-english-secret-key-change-in-production'
const JWT_EXPIRES_IN = '7d'

// 扩展Request类型
declare module 'express' {
  interface Request {
    user?: {
      id: number
      email: string
      role: string
      status: string
    }
  }
}

// 生成JWT Token
const generateToken = (userId: number): string => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })
}

// 验证JWT中间件
export const authMiddleware = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError(401, '请先登录')
    }

    const token = authHeader.substring(7)
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, status: true },
    })

    if (!user) {
      throw new AppError(401, '用户不存在')
    }

    if (user.status === 'BANNED') {
      throw new AppError(403, '账号已被封禁')
    }

    if (user.status === 'PENDING' || user.status === 'REJECTED') {
      throw new AppError(403, '账号尚未通过审核')
    }

    req.user = user
    next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError(401, '登录已过期，请重新登录'))
    } else {
      next(error)
    }
  }
}

// 可选的认证中间件（不强制要求登录）
export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: number }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true, status: true },
      })

      if (user && user.status === 'APPROVED') {
        req.user = user
      }
    }
    next()
  } catch {
    next()
  }
}

// 管理员中间件
export const adminMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(new AppError(403, '需要管理员权限'))
  }
  next()
}

// 注册
router.post('/register', async (req: Request<object, object, RegisterInput>, res: Response, next: NextFunction) => {
  try {
    const data = registerSchema.parse(req.body)

    // 检查邮箱是否已存在
    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email },
    })
    if (existingEmail) {
      throw new AppError(409, '该邮箱已被注册')
    }

    // 检查用户名是否已存在
    const existingUsername = await prisma.user.findUnique({
      where: { username: data.username },
    })
    if (existingUsername) {
      throw new AppError(409, '该用户名已被使用')
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(data.password, 10)

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        password: hashedPassword,
        status: 'PENDING',
        role: 'MEMBER',
      },
    })

    res.status(201).json({
      status: 'success',
      message: '注册成功，请联系管理员审核',
      data: {
        id: user.id,
        email: user.email,
        username: user.username,
        status: user.status,
      },
    })
  } catch (error) {
    next(error)
  }
})

// 登录
router.post('/login', async (req: Request<object, object, LoginInput>, res: Response, next: NextFunction) => {
  try {
    const data = loginSchema.parse(req.body)

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    })

    if (!user) {
      throw new AppError(401, '邮箱或密码错误')
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(data.password, user.password)
    if (!isPasswordValid) {
      throw new AppError(401, '邮箱或密码错误')
    }

    // 检查账号状态
    if (user.status === 'BANNED') {
      throw new AppError(403, '账号已被封禁')
    }

    if (user.status === 'PENDING') {
      throw new AppError(403, '账号尚未通过审核，请联系管理员')
    }

    if (user.status === 'REJECTED') {
      throw new AppError(403, '账号申请已被驳回')
    }

    // 检查会员有效期
    if (user.expiresAt && new Date() > user.expiresAt) {
      throw new AppError(403, '会员已过期，请联系管理员续期')
    }

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    // 生成token
    const token = generateToken(user.id)

    res.json({
      status: 'success',
      data: {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          avatar: user.avatar,
          role: user.role,
          status: user.status,
          approvedAt: user.approvedAt,
          expiresAt: user.expiresAt,
          createdAt: user.createdAt,
          lastLoginAt: user.lastLoginAt,
        },
        token,
      },
    })
  } catch (error) {
    next(error)
  }
})

// 获取当前用户信息
router.get('/profile', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        username: true,
        avatar: true,
        role: true,
        status: true,
        approvedAt: true,
        expiresAt: true,
        createdAt: true,
        lastLoginAt: true,
        _count: {
          select: {
            wordFavorites: true,
            sentenceFavorites: true,
          },
        },
      },
    })

    res.json({
      status: 'success',
      data: user,
    })
  } catch (error) {
    next(error)
  }
})

export { router as authRouter }

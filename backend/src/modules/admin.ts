// Admin Module
import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { authMiddleware, adminMiddleware } from './auth'
import {
  approveUserSchema,
  createCategorySchema,
  createDifficultySchema,
  ApproveUserInput,
  CreateCategoryInput,
  CreateDifficultyInput,
} from '../types/admin.types'

const router = Router()

// 所有管理后台路由都需要管理员权限
router.use(authMiddleware, adminMiddleware)

// ============ 仪表盘 ============

router.get('/dashboard', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [totalUsers, pendingUsers, totalVideos, totalDictionaryWords] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'PENDING' } }),
      prisma.video.count({ where: { isActive: true } }),
      prisma.dictionary.count(),
    ])

    res.json({
      status: 'success',
      data: {
        totalUsers,
        pendingUsers,
        totalVideos,
        totalDictionaryWords,
      },
    })
  } catch (error) {
    next(error)
  }
})

// ============ 用户管理 ============

// 获取用户列表
router.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const status = req.query.status as string | undefined
    const search = req.query.search as string | undefined
    const skip = (page - 1) * pageSize

    const where: any = {}
    if (status && ['PENDING', 'APPROVED', 'REJECTED', 'BANNED'].includes(status)) {
      where.status = status
    }
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { username: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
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
      }),
      prisma.user.count({ where }),
    ])

    res.json({
      status: 'success',
      data: {
        list: users,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
    })
  } catch (error) {
    next(error)
  }
})

// 审核通过用户
router.post('/users/:id/approve', async (req: Request<{ id: string }, object, ApproveUserInput>, res: Response, next: NextFunction) => {
  try {
    const userId = Number(req.params.id)
    const data = approveUserSchema.parse(req.body)

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new AppError(404, '用户不存在')
    }

    if (user.status === 'APPROVED') {
      throw new AppError(400, '该用户已通过审核')
    }

    // 计算过期时间
    const expiresAt = new Date()
    expiresAt.setMonth(expiresAt.getMonth() + data.validityMonths)

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'APPROVED',
        approvedAt: new Date(),
        expiresAt,
      },
    })

    res.json({
      status: 'success',
      message: `审核通过，有效期${data.validityMonths}个月`,
      data: updatedUser,
    })
  } catch (error) {
    next(error)
  }
})

// 驳回用户
router.post('/users/:id/reject', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number(req.params.id)

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new AppError(404, '用户不存在')
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'REJECTED',
      },
    })

    res.json({
      status: 'success',
      message: '已驳回申请',
      data: updatedUser,
    })
  } catch (error) {
    next(error)
  }
})

// 封禁用户
router.post('/users/:id/ban', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number(req.params.id)

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new AppError(404, '用户不存在')
    }

    if (user.role === 'ADMIN') {
      throw new AppError(400, '不能封禁管理员账号')
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'BANNED',
      },
    })

    res.json({
      status: 'success',
      message: '账号已封禁',
      data: updatedUser,
    })
  } catch (error) {
    next(error)
  }
})

// 解封用户
router.post('/users/:id/unban', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = Number(req.params.id)

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      throw new AppError(404, '用户不存在')
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        status: 'APPROVED',
      },
    })

    res.json({
      status: 'success',
      message: '账号已解封',
      data: updatedUser,
    })
  } catch (error) {
    next(error)
  }
})

// ============ 分类管理 ============

router.get('/categories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: {
          select: { videos: true },
        },
      },
    })

    res.json({
      status: 'success',
      data: categories.map(c => ({
        ...c,
        videoCount: c._count.videos,
      })),
    })
  } catch (error) {
    next(error)
  }
})

router.post('/categories', async (req: Request<object, object, CreateCategoryInput>, res: Response, next: NextFunction) => {
  try {
    const data = createCategorySchema.parse(req.body)

    const existing = await prisma.category.findFirst({
      where: {
        OR: [
          { name: data.name },
          { slug: data.slug },
        ],
      },
    })

    if (existing) {
      throw new AppError(409, '分类名称或slug已存在')
    }

    const category = await prisma.category.create({
      data,
    })

    res.status(201).json({
      status: 'success',
      data: category,
    })
  } catch (error) {
    next(error)
  }
})

router.put('/categories/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id)
    const data = createCategorySchema.partial().parse(req.body)

    const category = await prisma.category.update({
      where: { id },
      data,
    })

    res.json({
      status: 'success',
      data: category,
    })
  } catch (error) {
    next(error)
  }
})

router.delete('/categories/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id)

    // 检查是否有视频使用该分类
    const videoCount = await prisma.video.count({
      where: { categoryId: id },
    })

    if (videoCount > 0) {
      throw new AppError(400, '该分类下存在视频，请先转移视频后再删除分类')
    }

    await prisma.category.delete({
      where: { id },
    })

    res.json({
      status: 'success',
      message: '分类已删除',
    })
  } catch (error) {
    next(error)
  }
})

// ============ 难度标签管理 ============

router.get('/difficulties', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const difficulties = await prisma.difficultyLevel.findMany({
      orderBy: { level: 'asc' },
      include: {
        _count: {
          select: { videos: true },
        },
      },
    })

    res.json({
      status: 'success',
      data: difficulties.map(d => ({
        ...d,
        videoCount: d._count.videos,
      })),
    })
  } catch (error) {
    next(error)
  }
})

router.post('/difficulties', async (req: Request<object, object, CreateDifficultyInput>, res: Response, next: NextFunction) => {
  try {
    const data = createDifficultySchema.parse(req.body)

    const difficulty = await prisma.difficultyLevel.create({
      data,
    })

    res.status(201).json({
      status: 'success',
      data: difficulty,
    })
  } catch (error) {
    next(error)
  }
})

router.delete('/difficulties/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id)

    const videoCount = await prisma.video.count({
      where: { difficultyId: id },
    })

    if (videoCount > 0) {
      throw new AppError(400, '该难度标签下存在视频，请先转移视频后再删除')
    }

    await prisma.difficultyLevel.delete({
      where: { id },
    })

    res.json({
      status: 'success',
      message: '难度标签已删除',
    })
  } catch (error) {
    next(error)
  }
})

// ============ 视频管理 ============

router.get('/videos', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 20
    const skip = (page - 1) * pageSize

    const [videos, total] = await Promise.all([
      prisma.video.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          difficulty: { select: { id: true, name: true, level: true } },
          _count: {
            select: { sentences: true },
          },
        },
      }),
      prisma.video.count(),
    ])

    res.json({
      status: 'success',
      data: {
        list: videos.map(v => ({
          ...v,
          sentenceCount: v._count.sentences,
        })),
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
    })
  } catch (error) {
    next(error)
  }
})

// ============ 系统配置 ============

router.get('/config', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const configs = await prisma.sysConfig.findMany()

    const configMap: Record<string, string> = {}
    configs.forEach(c => {
      configMap[c.key] = c.value
    })

    res.json({
      status: 'success',
      data: configMap,
    })
  } catch (error) {
    next(error)
  }
})

router.put('/config', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updates = req.body

    // 批量更新配置
    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined) {
        await prisma.sysConfig.upsert({
          where: { key },
          update: { value: String(value) },
          create: { key, value: String(value) },
        })
      }
    }

    res.json({
      status: 'success',
      message: '配置已更新',
    })
  } catch (error) {
    next(error)
  }
})

// ============ 词库管理 ============

router.get('/dictionary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 50
    const search = req.query.search as string | undefined
    const skip = (page - 1) * pageSize

    const where: any = {}
    if (search) {
      where.word = { contains: search.toLowerCase(), mode: 'insensitive' }
    }

    const [entries, total] = await Promise.all([
      prisma.dictionary.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { word: 'asc' },
      }),
      prisma.dictionary.count({ where }),
    ])

    res.json({
      status: 'success',
      data: {
        list: entries,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
    })
  } catch (error) {
    next(error)
  }
})

export { router as adminRouter }

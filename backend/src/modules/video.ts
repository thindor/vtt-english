// Video Module
import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { authMiddleware, optionalAuth } from './auth'
import {
  videoListQuerySchema,
  saveProgressSchema,
  VideoListQuery,
  SaveProgressInput,
} from '../types/video.types'

const router = Router()

// 获取视频列表
router.get('/', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = videoListQuerySchema.parse({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 20,
      categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
      difficultyId: req.query.difficultyId ? Number(req.query.difficultyId) : undefined,
      isFree: req.query.isFree === 'true' ? true : req.query.isFree === 'false' ? false : undefined,
      search: req.query.search as string | undefined,
    }) as VideoListQuery

    const { page, pageSize, categoryId, difficultyId, isFree, search } = query
    const skip = (page - 1) * pageSize

    // 构建查询条件
    const where: any = { isActive: true }

    // 如果用户未登录或未审核通过，只显示免费视频
    if (!req.user) {
      where.isFree = true
    } else if (isFree !== undefined) {
      where.isFree = isFree
    }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (difficultyId) {
      where.difficultyId = difficultyId
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    // 查询视频列表
    const [videos, total] = await Promise.all([
      prisma.video.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          difficulty: { select: { id: true, name: true, level: true } },
        },
      }),
      prisma.video.count({ where }),
    ])

    res.json({
      status: 'success',
      data: {
        list: videos,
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

// 获取视频详情（包含字幕）
router.get('/:id', optionalAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const videoId = Number(req.params.id)

    const video = await prisma.video.findUnique({
      where: { id: videoId, isActive: true },
      include: {
        category: { select: { id: true, name: true } },
        difficulty: { select: { id: true, name: true, level: true } },
        sentences: {
          orderBy: { sequence: 'asc' },
          include: {
            words: {
              orderBy: { startMs: 'asc' },
            },
          },
        },
      },
    })

    if (!video) {
      throw new AppError(404, '视频不存在')
    }

    // 检查访问权限
    if (!video.isFree && !req.user) {
      throw new AppError(401, '请登录后观看')
    }

    // 获取播放进度
    let progress = null
    if (req.user) {
      progress = await prisma.videoProgress.findUnique({
        where: {
          userId_videoId: {
            userId: req.user.id,
            videoId,
          },
        },
      })
    }

    // 获取用户已收藏的句子（用于前端标记）
    let favoritedSentenceIds: number[] = []
    if (req.user) {
      const favorites = await prisma.userSentenceFavorite.findMany({
        where: { userId: req.user.id, videoId },
        select: { sentenceId: true },
      })
      favoritedSentenceIds = favorites.map(f => f.sentenceId)
    }

    // 获取用户已收藏的单词（用于前端标记）
    let favoritedWords: string[] = []
    if (req.user) {
      const wordFavorites = await prisma.userWordFavorite.findMany({
        where: { userId: req.user.id },
        select: { word: true },
      })
      favoritedWords = wordFavorites.map(w => w.word.toLowerCase())
    }

    // 格式化返回数据
    const result = {
      id: video.id,
      title: video.title,
      description: video.description,
      coverUrl: video.coverUrl,
      videoPath: video.videoPath,
      durationMs: video.durationMs,
      isFree: video.isFree,
      viewCount: video.viewCount,
      category: video.category,
      difficulty: video.difficulty,
      createdAt: video.createdAt,
      progress: progress ? { currentTime: progress.currentTime } : null,
      sentences: video.sentences.map(s => ({
        id: s.id,
        sequence: s.sequence,
        start: s.startMs,
        end: s.endMs,
        textEn: s.textEn,
        textZh: s.textZh,
        isFavorited: favoritedSentenceIds.includes(s.id),
        words: s.words.map(w => ({
          id: w.id,
          text: w.text,
          lemma: w.lemma,
          start: w.startMs,
          end: w.endMs,
          charStart: w.charStart,
          charEnd: w.charEnd,
          isFavorited: favoritedWords.includes(w.text.toLowerCase()),
        })),
      })),
    }

    res.json({
      status: 'success',
      data: result,
    })
  } catch (error) {
    next(error)
  }
})

// 保存播放进度
router.post('/:id/progress', authMiddleware, async (req: Request<{ id: string }, object, SaveProgressInput>, res: Response, next: NextFunction) => {
  try {
    const videoId = Number(req.params.id)
    const data = saveProgressSchema.parse(req.body)

    // 验证视频是否存在
    const video = await prisma.video.findUnique({
      where: { id: videoId },
    })

    if (!video) {
      throw new AppError(404, '视频不存在')
    }

    // 更新或创建进度记录
    await prisma.videoProgress.upsert({
      where: {
        userId_videoId: {
          userId: req.user!.id,
          videoId,
        },
      },
      update: {
        currentTime: data.currentTime,
        lastWatched: new Date(),
      },
      create: {
        userId: req.user!.id,
        videoId,
        currentTime: data.currentTime,
      },
    })

    res.json({
      status: 'success',
      message: '进度保存成功',
    })
  } catch (error) {
    next(error)
  }
})

// 获取播放进度
router.get('/:id/progress', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const videoId = Number(req.params.id)

    const progress = await prisma.videoProgress.findUnique({
      where: {
        userId_videoId: {
          userId: req.user!.id,
          videoId,
        },
      },
    })

    res.json({
      status: 'success',
      data: progress || { currentTime: 0 },
    })
  } catch (error) {
    next(error)
  }
})

// 视频流（支持HTTP 206）
router.get('/stream/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const videoId = Number(req.params.id)

    const video = await prisma.video.findUnique({
      where: { id: videoId },
      select: { videoPath: true },
    })

    if (!video) {
      throw new AppError(404, '视频不存在')
    }

    // 这里简化处理，实际应该使用文件系统读取视频文件
    // 由于视频存储在本地，需要使用 fs 模块读取
    // 这里返回视频URL，让前端直接请求静态文件
    res.json({
      status: 'success',
      data: { videoPath: video.videoPath },
    })
  } catch (error) {
    next(error)
  }
})

export { router as videoRouter }

// Dictionary & Favorites Module
import { Router, Request, Response, NextFunction } from 'express'
import { prisma } from '../config/database'
import { AppError } from '../middleware/errorHandler'
import { authMiddleware } from './auth'
import {
  lookupWordSchema,
  favoriteWordSchema,
  wordFavoriteListQuerySchema,
  favoriteSentenceSchema,
  sentenceFavoriteListQuerySchema,
  LookupWordInput,
  FavoriteWordInput,
  WordFavoriteListQuery,
  FavoriteSentenceInput,
  SentenceFavoriteListQuery,
} from '../types/dictionary.types'

const router = Router()

// 常见词形还原映射（简化版，实际应使用完整的lemma数据库）
const commonLemmas: Record<string, string> = {
  // 复数
  'words': 'word', 'videos': 'video', 'users': 'user', 'categories': 'category',
  'sentences': 'sentence', 'dictionaries': 'dictionary', 'children': 'child',
  'people': 'person', 'men': 'man', 'women': 'woman', 'teeth': 'tooth',
  'feet': 'foot', 'mice': 'mouse', 'geese': 'goose', 'leaves': 'leaf',
  // 过去式
  'went': 'go', 'was': 'be', 'were': 'be', 'had': 'have', 'did': 'do',
  'said': 'say', 'got': 'get', 'made': 'make', 'came': 'come',
  'saw': 'see', 'knew': 'know', 'gave': 'give', 'found': 'find',
  'told': 'tell', 'asked': 'ask', 'took': 'take', 'thought': 'think',
  // 过去分词
  'been': 'be', 'done': 'do', 'seen': 'see', 'taken': 'take', 'given': 'give',
  'known': 'know',
  // 进行时
  'going': 'go', 'doing': 'do', 'being': 'be', 'having': 'have',
  'making': 'make', 'taking': 'take', 'seeing': 'see', 'coming': 'come',
  'getting': 'get', 'knowing': 'know', 'thinking': 'think', 'saying': 'say',
  // 比较级/最高级
  'better': 'good', 'best': 'good', 'worse': 'bad', 'worst': 'bad',
  'more': 'much', 'most': 'much', 'less': 'little', 'least': 'little',
}

// 清理单词（去除标点）
const cleanWord = (word: string): string => {
  return word.toLowerCase().replace(/[^a-z'-]/g, '')
}

// 简单的词形还原
const getLemma = (word: string): string => {
  const cleaned = cleanWord(word)
  // 先查映射表
  if (commonLemmas[cleaned]) {
    return commonLemmas[cleaned]
  }
  // 简单规则
  if (cleaned.endsWith('ies') && cleaned.length > 4) {
    return cleaned.slice(0, -3) + 'y' // stories -> story
  }
  if (cleaned.endsWith('es') && cleaned.length > 3) {
    const base = cleaned.slice(0, -2)
    if (base.endsWith('s') || base.endsWith('x') || base.endsWith('z') || base.endsWith('ch') || base.endsWith('sh')) {
      return base // boxes -> box
    }
    return cleaned
  }
  if (cleaned.endsWith('s') && !cleaned.endsWith('ss') && cleaned.length > 2) {
    return cleaned.slice(0, -1) // words -> word
  }
  if (cleaned.endsWith('ed') && cleaned.length > 4) {
    return cleaned.slice(0, -2) // worked -> work
  }
  if (cleaned.endsWith('ing') && cleaned.length > 5) {
    return cleaned.slice(0, -3) // working -> work
  }
  if (cleaned.endsWith('ly') && cleaned.length > 4) {
    return cleaned.slice(0, -2) // quickly -> quick
  }
  return cleaned
}

// ============ 词典查询 ============

// 查词
router.post('/lookup', async (req: Request<object, object, LookupWordInput>, res: Response, next: NextFunction) => {
  try {
    const data = lookupWordSchema.parse(req.body)
    const cleanedWord = cleanWord(data.word)
    const lemma = getLemma(cleanedWord)

    // 先查原词
    let entry = await prisma.dictionary.findUnique({
      where: { word: cleanedWord },
    })

    // 如果没找到，查词形还原后的词
    if (!entry && lemma !== cleanedWord) {
      entry = await prisma.dictionary.findUnique({
        where: { word: lemma },
      })
    }

    // 如果还没找到，查lemma映射表
    if (!entry) {
      const mapping = await prisma.lemmaMapping.findUnique({
        where: { word: cleanedWord },
      })
      if (mapping) {
        entry = await prisma.dictionary.findUnique({
          where: { word: mapping.lemma },
        })
      }
    }

    if (!entry) {
      return res.json({
        status: 'success',
        data: null,
        message: '未找到该单词',
      })
    }

    return res.json({
      status: 'success',
      data: {
        id: entry.id,
        word: entry.word,
        lemma: entry.lemma,
        phonetic: entry.phonetic,
        definitions: entry.definitions,
      },
    })
  } catch (error) {
    return next(error)
  }
})

// ============ 生词收藏 ============

// 收藏生词
router.post('/favorites/words', authMiddleware, async (req: Request<object, object, FavoriteWordInput>, res: Response, next: NextFunction) => {
  try {
    const data = favoriteWordSchema.parse(req.body)
    const cleanedWord = cleanWord(data.word)
    const lemma = data.lemma || getLemma(cleanedWord)

    // 检查是否已收藏
    const existing = await prisma.userWordFavorite.findUnique({
      where: {
        userId_word: {
          userId: req.user!.id,
          word: cleanedWord,
        },
      },
    })

    if (existing) {
      return res.json({
        status: 'success',
        message: '该单词已在生词本中',
        data: existing,
      })
    }

    // 创建收藏
    const favorite = await prisma.userWordFavorite.create({
      data: {
        userId: req.user!.id,
        word: cleanedWord,
        lemma,
        sourceText: data.sourceText,
        videoId: data.videoId,
        sentenceId: data.sentenceId,
      },
    })

    return res.status(201).json({
      status: 'success',
      message: '已加入生词本',
      data: favorite,
    })
  } catch (error) {
    return next(error)
  }
})

// 获取生词本列表
router.get('/favorites/words', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = wordFavoriteListQuerySchema.parse({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 50,
      sortBy: (req.query.sortBy as string) || 'createdAt',
      sortOrder: (req.query.sortOrder as string) || 'desc',
      search: req.query.search as string | undefined,
    }) as WordFavoriteListQuery

    const { page, pageSize, sortBy, sortOrder, search } = query
    const skip = (page - 1) * pageSize

    const where: any = { userId: req.user!.id }
    if (search) {
      where.word = { contains: search.toLowerCase(), mode: 'insensitive' }
    }

    const [favorites, total] = await Promise.all([
      prisma.userWordFavorite.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { [sortBy]: sortOrder },
      }),
      prisma.userWordFavorite.count({ where }),
    ])

    // 获取词典释义
    const words = favorites.map(f => f.word)
    const dictionaryEntries = await prisma.dictionary.findMany({
      where: { word: { in: words } },
    })
    const entryMap = new Map(dictionaryEntries.map(e => [e.word, e]))

    const result = favorites.map(f => {
      const entry = entryMap.get(f.word) || entryMap.get(f.lemma || '')
      return {
        id: f.id,
        word: f.word,
        lemma: f.lemma,
        phonetic: entry?.phonetic || null,
        definitions: entry?.definitions || null,
        sourceText: f.sourceText,
        createdAt: f.createdAt,
      }
    })

    return res.json({
      status: 'success',
      data: {
        list: result,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      },
    })
  } catch (error) {
    return next(error)
  }
})

// 移除生词
router.delete('/favorites/words/:id', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id)

    const favorite = await prisma.userWordFavorite.findFirst({
      where: { id, userId: req.user!.id },
    })

    if (!favorite) {
      throw new AppError(404, '未找到该生词')
    }

    await prisma.userWordFavorite.delete({
      where: { id },
    })

    return res.json({
      status: 'success',
      message: '已从生词本移除',
    })
  } catch (error) {
    return next(error)
  }
})

// 导出生词本
router.get('/favorites/words/export', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const favorites = await prisma.userWordFavorite.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    })

    const words = favorites.map(f => f.word)
    const dictionaryEntries = await prisma.dictionary.findMany({
      where: { word: { in: words } },
    })
    const entryMap = new Map(dictionaryEntries.map(e => [e.word, e]))

    // 生成CSV
    const csvHeader = 'Word,Lemma,Phonetic,Definitions,Added Date\n'
    const csvContent = favorites.map(f => {
      const entry = entryMap.get(f.word) || entryMap.get(f.lemma || '')
      const definitions = entry?.definitions
        ? (entry.definitions as any[]).map((d: any) => `${d.pos} ${d.meaning}`).join('; ')
        : ''
      return `"${f.word}","${f.lemma || ''}","${entry?.phonetic || ''}","${definitions}","${f.createdAt.toISOString()}"`
    }).join('\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="vocabulary.csv"')
    return res.send('\ufeff' + csvHeader + csvContent) // 添加BOM以支持Excel正确识别UTF-8
  } catch (error) {
    return next(error)
  }
})

// ============ 金句收藏 ============

// 收藏金句
router.post('/favorites/sentences', authMiddleware, async (req: Request<object, object, FavoriteSentenceInput>, res: Response, next: NextFunction) => {
  try {
    const data = favoriteSentenceSchema.parse(req.body)

    // 获取句子信息
    const sentence = await prisma.videoSentence.findUnique({
      where: { id: data.sentenceId },
      include: { video: { select: { id: true } } },
    })

    if (!sentence) {
      throw new AppError(404, '句子不存在')
    }

    // 检查是否已收藏
    const existing = await prisma.userSentenceFavorite.findUnique({
      where: {
        userId_sentenceId: {
          userId: req.user!.id,
          sentenceId: data.sentenceId,
        },
      },
    })

    if (existing) {
      return res.json({
        status: 'success',
        message: '该句子已在金句本中',
        data: existing,
      })
    }

    // 创建收藏
    const favorite = await prisma.userSentenceFavorite.create({
      data: {
        userId: req.user!.id,
        videoId: sentence.videoId,
        sentenceId: sentence.id,
        textEn: sentence.textEn,
        textZh: sentence.textZh,
      },
    })

    return res.status(201).json({
      status: 'success',
      message: '已加入金句本',
      data: favorite,
    })
  } catch (error) {
    return next(error)
  }
})

// 获取金句本列表
router.get('/favorites/sentences', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = sentenceFavoriteListQuerySchema.parse({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 20,
      search: req.query.search as string | undefined,
    }) as SentenceFavoriteListQuery

    const { page, pageSize, search } = query
    const skip = (page - 1) * pageSize

    const where: any = { userId: req.user!.id }
    if (search) {
      where.OR = [
        { textEn: { contains: search, mode: 'insensitive' } },
        { textZh: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [favorites, total] = await Promise.all([
      prisma.userSentenceFavorite.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          video: {
            select: { id: true, title: true },
          },
          sentence: {
            select: { id: true, startMs: true, endMs: true },
          },
        },
      }),
      prisma.userSentenceFavorite.count({ where }),
    ])

    return res.json({
      status: 'success',
      data: {
        list: favorites.map(f => ({
          id: f.id,
          textEn: f.textEn,
          textZh: f.textZh,
          videoId: f.videoId,
          videoTitle: f.video?.title,
          sentenceId: f.sentenceId,
          startTime: f.sentence?.startMs,
          endTime: f.sentence?.endMs,
          createdAt: f.createdAt,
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
    return next(error)
  }
})

// 移除金句
router.delete('/favorites/sentences/:id', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id)

    const favorite = await prisma.userSentenceFavorite.findFirst({
      where: { id, userId: req.user!.id },
    })

    if (!favorite) {
      throw new AppError(404, '未找到该金句')
    }

    await prisma.userSentenceFavorite.delete({
      where: { id },
    })

    return res.json({
      status: 'success',
      message: '已从金句本移除',
    })
  } catch (error) {
    return next(error)
  }
})

// 导出金句本
router.get('/favorites/sentences/export', authMiddleware, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const favorites = await prisma.userSentenceFavorite.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        video: { select: { id: true, title: true } },
      },
    })

    // 生成CSV
    const csvHeader = 'English,Chinese,Video,Added Date\n'
    const csvContent = favorites.map(f => {
      return `"${f.textEn.replace(/"/g, '""')}","${(f.textZh || '').replace(/"/g, '""')}","${f.video?.title || ''}","${f.createdAt.toISOString()}"`
    }).join('\n')

    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="sentences.csv"')
    return res.send('\ufeff' + csvHeader + csvContent)
  } catch (error) {
    return next(error)
  }
})

export { router as dictionaryRouter }

// Video Types
import { z } from 'zod'

// 创建视频请求
export const createVideoSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200, '标题最多200个字符'),
  description: z.string().max(2000, '描述最多2000个字符').optional(),
  videoPath: z.string().min(1, '视频路径不能为空'),
  coverUrl: z.string().url('封面图URL格式不正确').optional(),
  durationMs: z.number().int().min(0).default(0),
  fileSize: z.number().int().min(0).default(0),
  categoryId: z.number().int().positive().optional(),
  difficultyId: z.number().int().positive().optional(),
  isFree: z.boolean().default(false),
})

export type CreateVideoInput = z.infer<typeof createVideoSchema>

// 更新视频请求
export const updateVideoSchema = createVideoSchema.partial()

export type UpdateVideoInput = z.infer<typeof updateVideoSchema>

// 视频列表查询
export const videoListQuerySchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  categoryId: z.number().int().positive().optional(),
  difficultyId: z.number().int().positive().optional(),
  isFree: z.boolean().optional(),
  search: z.string().max(100).optional(),
})

export type VideoListQuery = z.infer<typeof videoListQuerySchema>

// 字幕数据结构
export const wordSchema = z.object({
  id: z.number(),
  text: z.string(),
  lemma: z.string().nullable(),
  start: z.number(), // 毫秒
  end: z.number(),
  charStart: z.number(),
  charEnd: z.number(),
})

export const sentenceSchema = z.object({
  id: z.number(),
  sequence: z.number(),
  start: z.number(), // 毫秒
  end: z.number(),
  textEn: z.string(),
  textZh: z.string().nullable(),
  words: z.array(wordSchema),
})

export const videoDetailSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  coverUrl: z.string().nullable(),
  videoPath: z.string(),
  durationMs: z.number(),
  isFree: z.boolean(),
  categoryId: z.number().nullable(),
  difficultyId: z.number().nullable(),
  viewCount: z.number(),
  createdAt: z.date(),
  sentences: z.array(sentenceSchema),
})

export type VideoDetail = z.infer<typeof videoDetailSchema>

// 播放进度
export const saveProgressSchema = z.object({
  currentTime: z.number().min(0),
})

export type SaveProgressInput = z.infer<typeof saveProgressSchema>

// 上传字幕
export const uploadSubtitleSchema = z.object({
  sentences: z.array(z.object({
    sequence: z.number().int().min(1),
    startMs: z.number().int().min(0),
    endMs: z.number().int().min(0),
    textEn: z.string().min(1),
    textZh: z.string().optional(),
    words: z.array(z.object({
      text: z.string(),
      lemma: z.string().optional(),
      startMs: z.number().int().min(0),
      endMs: z.number().int().min(0),
      charStart: z.number().int().min(0),
      charEnd: z.number().int().min(0),
    })).optional(),
  })),
})

export type UploadSubtitleInput = z.infer<typeof uploadSubtitleSchema>

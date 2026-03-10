// Dictionary Types
import { z } from 'zod'

// 查词请求
export const lookupWordSchema = z.object({
  word: z.string().min(1, '请输入要查询的单词'),
})

export type LookupWordInput = z.infer<typeof lookupWordSchema>

// 词典条目
export const dictionaryEntrySchema = z.object({
  id: z.number(),
  word: z.string(),
  lemma: z.string().nullable(),
  phonetic: z.string().nullable(),
  definitions: z.array(z.object({
    pos: z.string(), // part of speech: n., v., adj., etc.
    meaning: z.string(),
  })).nullable(),
})

export type DictionaryEntry = z.infer<typeof dictionaryEntrySchema>

// 收藏生词
export const favoriteWordSchema = z.object({
  word: z.string().min(1),
  lemma: z.string().optional(),
  sourceText: z.string().optional(),
  videoId: z.number().int().positive().optional(),
  sentenceId: z.number().int().positive().optional(),
})

export type FavoriteWordInput = z.infer<typeof favoriteWordSchema>

// 生词本列表查询
export const wordFavoriteListQuerySchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(50),
  sortBy: z.enum(['createdAt', 'word']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().max(100).optional(),
})

export type WordFavoriteListQuery = z.infer<typeof wordFavoriteListQuerySchema>

// 收藏金句
export const favoriteSentenceSchema = z.object({
  sentenceId: z.number().int().positive(),
})

export type FavoriteSentenceInput = z.infer<typeof favoriteSentenceSchema>

// 金句本列表查询
export const sentenceFavoriteListQuerySchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  search: z.string().max(100).optional(),
})

export type SentenceFavoriteListQuery = z.infer<typeof sentenceFavoriteListQuerySchema>

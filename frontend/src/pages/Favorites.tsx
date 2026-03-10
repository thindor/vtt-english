// Favorites Page - 生词本和金句本
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { dictionaryApi, WordFavorite, SentenceFavorite } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FadeIn, Stagger, HoverLift } from '@/components/MotionPrimitives'
import {
  ArrowLeft,
  Star,
  Search,
  Download,
  Trash2,
  Play,
  SortAsc,
  SortDesc,
} from 'lucide-react'
import { toast } from 'sonner'

export default function Favorites() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<'words' | 'sentences'>('words')
  const [searchWord, setSearchWord] = useState('')
  const [searchSentence, setSearchSentence] = useState('')
  const [sortBy, setSortBy] = useState<'createdAt' | 'word'>('createdAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  // Redirect if not authenticated
  if (!isAuthenticated) {
    navigate('/login')
    return null
  }

  // Fetch word favorites
  const {
    data: wordData,
    isLoading: wordsLoading,
  } = useQuery({
    queryKey: ['wordFavorites', { search: searchWord, sortBy, sortOrder }],
    queryFn: () => dictionaryApi.getWordFavorites({
      pageSize: 100,
      search: searchWord || undefined,
      sortBy,
      sortOrder,
    }),
  })

  // Fetch sentence favorites
  const {
    data: sentenceData,
    isLoading: sentencesLoading,
  } = useQuery({
    queryKey: ['sentenceFavorites', { search: searchSentence }],
    queryFn: () => dictionaryApi.getSentenceFavorites({
      pageSize: 100,
      search: searchSentence || undefined,
    }),
  })

  // Remove word mutation
  const removeWordMutation = useMutation({
    mutationFn: (id: number) => dictionaryApi.removeWordFavorite(id),
    onSuccess: () => {
      toast.success('已从生词本移除')
      queryClient.invalidateQueries({ queryKey: ['wordFavorites'] })
    },
  })

  // Remove sentence mutation
  const removeSentenceMutation = useMutation({
    mutationFn: (id: number) => dictionaryApi.removeSentenceFavorite(id),
    onSuccess: () => {
      toast.success('已从金句本移除')
      queryClient.invalidateQueries({ queryKey: ['sentenceFavorites'] })
    },
  })

  // Export handlers
  const handleExportWords = async () => {
    try {
      const response = await dictionaryApi.exportWordFavorites()
      const url = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'vocabulary.csv'
      link.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      toast.error('导出失败')
    }
  }

  const handleExportSentences = async () => {
    try {
      const response = await dictionaryApi.exportSentenceFavorites()
      const url = window.URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'sentences.csv'
      link.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      toast.error('导出失败')
    }
  }

  const words = wordData?.data.data.list || []
  const sentences = sentenceData?.data.data.list || []

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-14 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回
          </Button>
          <h1 className="font-semibold">我的收藏</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6">
        <FadeIn>
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'words' | 'sentences')}>
            <TabsList className="mb-6">
              <TabsTrigger value="words" className="gap-2">
                <Star className="h-4 w-4" />
                生词本 ({words.length})
              </TabsTrigger>
              <TabsTrigger value="sentences" className="gap-2">
                <Star className="h-4 w-4" />
                金句本 ({sentences.length})
              </TabsTrigger>
            </TabsList>

            {/* Word Favorites Tab */}
            <TabsContent value="words">
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                  <CardTitle className="text-lg">生词本</CardTitle>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    >
                      {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleExportWords}>
                      <Download className="h-4 w-4 mr-1" />
                      导出
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="搜索单词..."
                        value={searchWord}
                        onChange={(e) => setSearchWord(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {wordsLoading ? (
                    <div className="space-y-2">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="p-4 rounded-lg border">
                          <div className="h-4 bg-muted rounded animate-pulse w-1/4 mb-2" />
                          <div className="h-3 bg-muted rounded animate-pulse w-1/2" />
                        </div>
                      ))}
                    </div>
                  ) : words.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      {searchWord ? '未找到匹配的单词' : '暂无收藏的单词'}
                    </div>
                  ) : (
                    <ScrollArea className="h-[60vh]">
                      <Stagger className="space-y-2 pr-4">
                        {words.map((word) => (
                          <HoverLift key={word.id}>
                            <Card>
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-lg font-semibold">{word.word}</span>
                                      {word.phonetic && (
                                        <span className="text-sm text-muted-foreground">
                                          {word.phonetic}
                                        </span>
                                      )}
                                    </div>
                                    {word.definitions && word.definitions.length > 0 && (
                                      <div className="space-y-1">
                                        {word.definitions.map((def, idx) => (
                                          <div key={idx} className="flex gap-2 text-sm">
                                            <Badge variant="outline" className="shrink-0">
                                              {def.pos}
                                            </Badge>
                                            <span className="text-muted-foreground">
                                              {def.meaning}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    {word.sourceText && (
                                      <p className="text-sm text-muted-foreground mt-2 italic">
                                        "{word.sourceText}"
                                      </p>
                                    )}
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeWordMutation.mutate(word.id)}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          </HoverLift>
                        ))}
                      </Stagger>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Sentence Favorites Tab */}
            <TabsContent value="sentences">
              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-4">
                  <CardTitle className="text-lg">金句本</CardTitle>
                  <Button variant="outline" size="sm" onClick={handleExportSentences}>
                    <Download className="h-4 w-4 mr-1" />
                    导出
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="搜索句子..."
                        value={searchSentence}
                        onChange={(e) => setSearchSentence(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {sentencesLoading ? (
                    <div className="space-y-2">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="p-4 rounded-lg border">
                          <div className="h-4 bg-muted rounded animate-pulse w-full mb-2" />
                          <div className="h-3 bg-muted rounded animate-pulse w-2/3" />
                        </div>
                      ))}
                    </div>
                  ) : sentences.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      {searchSentence ? '未找到匹配的句子' : '暂无收藏的句子'}
                    </div>
                  ) : (
                    <ScrollArea className="h-[60vh]">
                      <Stagger className="space-y-2 pr-4">
                        {sentences.map((sentence) => (
                          <HoverLift key={sentence.id}>
                            <Card>
                              <CardContent className="p-4">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <p className="font-medium mb-1">{sentence.textEn}</p>
                                    {sentence.textZh && (
                                      <p className="text-sm text-muted-foreground mb-2">
                                        {sentence.textZh}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                      {sentence.videoTitle && (
                                        <span className="truncate max-w-[200px]">
                                          {sentence.videoTitle}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex gap-1 shrink-0">
                                    {sentence.videoId && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => navigate(`/video/${sentence.videoId}?t=${sentence.startTime ? sentence.startTime / 1000 : 0}`)}
                                        title="回到视频"
                                      >
                                        <Play className="h-4 w-4" />
                                      </Button>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeSentenceMutation.mutate(sentence.id)}
                                    >
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </HoverLift>
                        ))}
                      </Stagger>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </FadeIn>
      </main>
    </div>
  )
}

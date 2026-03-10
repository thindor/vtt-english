// Video Player Page - 沉浸式学习核心页面
import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { videoApi, dictionaryApi, VideoDetail, Sentence, Word } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FadeIn, Stagger } from '@/components/MotionPrimitives'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  RotateCcw,
  ArrowLeft,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

// 格式化时间（毫秒 -> mm:ss）
const formatTime = (ms: number): string => {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`
}

// 从视频路径获取可播放URL
const getVideoUrl = (path: string): string => {
  // 假设视频存储在 /uploads/videos/ 目录下
  if (path.startsWith('http')) return path
  return `/uploads${path}`
}

export default function VideoPlayer() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  const videoRef = useRef<HTMLVideoElement>(null)
  const subtitleListRef = useRef<HTMLDivElement>(null)
  const progressTimerRef = useRef<NodeJS.Timeout | null>(null)

  // Player state
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isLoopingSentence, setIsLoopingSentence] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [subtitleMode, setSubtitleMode] = useState<'both' | 'en' | 'zh'>('both')

  // Current sentence
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(-1)
  const [currentWordIndex, setCurrentWordIndex] = useState(-1)

  // Dictionary modal
  const [showDictionary, setShowDictionary] = useState(false)
  const [selectedWord, setSelectedWord] = useState<string>('')
  const [dictionaryEntry, setDictionaryEntry] = useState<any>(null)
  const [isWordFavorited, setIsWordFavorited] = useState(false)

  // Fetch video detail
  const { data, isLoading, error } = useQuery({
    queryKey: ['video', id],
    queryFn: () => videoApi.getDetail(Number(id)),
    enabled: !!id,
  })

  const video = data?.data.data
  const sentences = video?.sentences || []

  // Save progress mutation
  const saveProgressMutation = useMutation({
    mutationFn: (time: number) => videoApi.saveProgress(Number(id), time),
  })

  // Add word favorite mutation
  const addWordFavoriteMutation = useMutation({
    mutationFn: (data: { word: string; lemma?: string; sourceText?: string }) =>
      dictionaryApi.addWordFavorite(data),
    onSuccess: () => {
      toast.success('已加入生词本')
      setIsWordFavorited(true)
      queryClient.invalidateQueries({ queryKey: ['wordFavorites'] })
    },
  })

  // Add sentence favorite mutation
  const addSentenceFavoriteMutation = useMutation({
    mutationFn: (sentenceId: number) => dictionaryApi.addSentenceFavorite(sentenceId),
    onSuccess: () => {
      toast.success('已加入金句本')
      queryClient.invalidateQueries({ queryKey: ['sentenceFavorites'] })
      queryClient.invalidateQueries({ queryKey: ['video', id] })
    },
  })

  // Restore progress on mount
  useEffect(() => {
    if (video?.progress && videoRef.current) {
      videoRef.current.currentTime = video.progress.currentTime
      setCurrentTime(video.progress.currentTime)
    }
  }, [video?.progress])

  // Update current sentence and word based on time
  const updateCurrentSentence = useCallback(() => {
    if (!videoRef.current || sentences.length === 0) return

    const time = videoRef.current.currentTime * 1000 // Convert to ms
    setCurrentTime(videoRef.current.currentTime)

    // Find current sentence
    const sentenceIdx = sentences.findIndex(
      (s) => time >= s.start && time < s.end
    )

    if (sentenceIdx !== currentSentenceIndex) {
      setCurrentSentenceIndex(sentenceIdx)

      // Auto-scroll to current sentence
      if (subtitleListRef.current) {
        const sentenceElement = subtitleListRef.current.querySelector(
          `[data-sentence-index="${sentenceIdx}"]`
        )
        if (sentenceElement) {
          sentenceElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
    }

    // Find current word
    if (sentenceIdx >= 0) {
      const currentSentence = sentences[sentenceIdx]
      const wordIdx = currentSentence.words.findIndex(
        (w) => time >= w.start && time < w.end
      )
      setCurrentWordIndex(wordIdx)
    } else {
      setCurrentWordIndex(-1)
    }

    // Handle sentence loop
    if (isLoopingSentence && sentenceIdx >= 0) {
      const currentSentence = sentences[sentenceIdx]
      if (time >= currentSentence.end - 50) {
        videoRef.current.currentTime = currentSentence.start / 1000
      }
    }
  }, [sentences, currentSentenceIndex, isLoopingSentence])

  // Save progress periodically
  useEffect(() => {
    if (isAuthenticated && isPlaying) {
      progressTimerRef.current = setInterval(() => {
        if (videoRef.current) {
          saveProgressMutation.mutate(videoRef.current.currentTime)
        }
      }, 10000) // Save every 10 seconds
    }

    return () => {
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current)
      }
    }
  }, [isAuthenticated, isPlaying])

  // Video event handlers
  const handleTimeUpdate = () => {
    updateCurrentSentence()
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration)
    }
  }

  const handlePlay = () => setIsPlaying(true)
  const handlePause = () => setIsPlaying(false)
  const handleEnded = () => setIsPlaying(false)

  // Player controls
  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
    }
  }

  const skipSentence = (direction: 'prev' | 'next') => {
    if (currentSentenceIndex < 0) return

    const newIndex = direction === 'next'
      ? Math.min(currentSentenceIndex + 1, sentences.length - 1)
      : Math.max(currentSentenceIndex - 1, 0)

    const targetSentence = sentences[newIndex]
    if (videoRef.current && targetSentence) {
      videoRef.current.currentTime = targetSentence.start / 1000
    }
  }

  const replayCurrentSentence = () => {
    if (currentSentenceIndex >= 0 && videoRef.current) {
      const currentSentence = sentences[currentSentenceIndex]
      videoRef.current.currentTime = currentSentence.start / 1000
      videoRef.current.play()
    }
  }

  const seekTo = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time
    }
  }

  // Word click handler
  const handleWordClick = async (word: Word, sentence: Sentence) => {
    if (videoRef.current) {
      videoRef.current.pause()
    }

    setSelectedWord(word.text)
    setIsWordFavorited(word.isFavorited)

    try {
      const response = await dictionaryApi.lookup(word.text)
      setDictionaryEntry(response.data.data)
      setShowDictionary(true)
    } catch (error) {
      toast.error('查词失败')
    }
  }

  // Sentence click handler
  const handleSentenceClick = (sentence: Sentence) => {
    if (videoRef.current) {
      videoRef.current.currentTime = sentence.start / 1000
    }
  }

  // Toggle sentence favorite
  const toggleSentenceFavorite = (sentence: Sentence, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!sentence.isFavorited) {
      addSentenceFavoriteMutation.mutate(sentence.id)
    }
  }

  // Add word to favorites
  const addWordToFavorites = () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!isWordFavorited) {
      addWordFavoriteMutation.mutate({
        word: selectedWord,
        sourceText: sentences[currentSentenceIndex]?.textEn,
      })
    }
  }

  // Check access
  if (!isLoading && video && !video.isFree && !isAuthenticated) {
    navigate('/login')
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Skeleton className="h-8 w-48 mx-auto mb-4" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    )
  }

  if (error || !video) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">视频不存在或加载失败</p>
          <Button onClick={() => navigate('/')}>返回首页</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-14 items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回
          </Button>
          <h1 className="font-semibold truncate flex-1">{video.title}</h1>
          {video.category && (
            <Badge variant="secondary">{video.category.name}</Badge>
          )}
          {video.difficulty && (
            <Badge variant="outline">{video.difficulty.name}</Badge>
          )}
        </div>
      </header>

      {/* Main Content - PC/iPad: 左右分栏 */}
      <main className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Video & Controls */}
          <FadeIn>
            <div className="space-y-4">
              {/* Video Player */}
              <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  src={getVideoUrl(video.videoPath)}
                  className="w-full h-full"
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onPlay={handlePlay}
                  onPause={handlePause}
                  onEnded={handleEnded}
                  onClick={togglePlay}
                />

                {/* Play/Pause overlay */}
                {!isPlaying && (
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
                    onClick={togglePlay}
                  >
                    <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
                      <Play className="h-8 w-8 text-primary ml-1" />
                    </div>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground w-12">
                  {formatTime(currentTime * 1000)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="flex-1 h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <span className="text-sm text-muted-foreground w-12">
                  {formatTime(video.durationMs)}
                </span>
              </div>

              {/* Control Buttons */}
              <div className="flex items-center justify-center gap-2">
                <Button
                  variant={isLoopingSentence ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setIsLoopingSentence(!isLoopingSentence)}
                  title="单句循环"
                >
                  <Repeat className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => skipSentence('prev')}>
                  <SkipBack className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={replayCurrentSentence}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
                <Button size="lg" onClick={togglePlay} className="w-14 h-14 rounded-full">
                  {isPlaying ? (
                    <Pause className="h-6 w-6" />
                  ) : (
                    <Play className="h-6 w-6 ml-0.5" />
                  )}
                </Button>
                <Button variant="outline" size="sm" onClick={() => skipSentence('next')}>
                  <SkipForward className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPlaybackRate(r => r === 1 ? 0.75 : r === 0.75 ? 1.25 : 1)}
                >
                  {playbackRate}x
                </Button>
                <Button variant="outline" size="sm" onClick={() => setIsMuted(!isMuted)}>
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </Button>
              </div>

              {/* Current Sentence Focus Area */}
              {currentSentenceIndex >= 0 && sentences[currentSentenceIndex] && (
                <Card className="bg-muted/50">
                  <CardContent className="p-6 text-center">
                    <p className="text-xl font-medium mb-2">
                      {(() => {
                        const sentence = sentences[currentSentenceIndex]
                        const words = sentence.words
                        let result: React.ReactNode[] = []
                        let lastIndex = 0

                        words.forEach((word, idx) => {
                          if (word.charStart > lastIndex) {
                            result.push(
                              <span key={`text-${idx}`}>
                                {sentence.textEn.slice(lastIndex, word.charStart)}
                              </span>
                            )
                          }
                          result.push(
                            <span
                              key={`word-${idx}`}
                              className={cn(
                                'cursor-pointer transition-colors',
                                idx === currentWordIndex
                                  ? 'text-primary font-bold'
                                  : 'hover:text-primary',
                                word.isFavorited && 'underline decoration-primary'
                              )}
                              onClick={() => handleWordClick(word, sentence)}
                            >
                              {sentence.textEn.slice(word.charStart, word.charEnd)}
                            </span>
                          )
                          lastIndex = word.charEnd
                        })

                        if (lastIndex < sentence.textEn.length) {
                          result.push(
                            <span key="end">{sentence.textEn.slice(lastIndex)}</span>
                          )
                        }

                        return result
                      })()}
                    </p>
                    {(subtitleMode === 'both' || subtitleMode === 'zh') && (
                      <p className="text-muted-foreground">
                        {sentences[currentSentenceIndex].textZh}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Subtitle Mode Toggle */}
              <div className="flex justify-center gap-2">
                <Button
                  variant={subtitleMode === 'both' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSubtitleMode('both')}
                >
                  双语
                </Button>
                <Button
                  variant={subtitleMode === 'en' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSubtitleMode('en')}
                >
                  仅英文
                </Button>
                <Button
                  variant={subtitleMode === 'zh' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSubtitleMode('zh')}
                >
                  仅中文
                </Button>
              </div>
            </div>
          </FadeIn>

          {/* Right: Subtitle List */}
          <FadeIn delay={0.1}>
            <Card className="h-[calc(100vh-180px)] flex flex-col">
              <div className="p-4 border-b flex items-center justify-between">
                <h2 className="font-semibold">字幕列表</h2>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => navigate('/favorites')}>
                    <Star className="h-4 w-4 mr-1" />
                    我的收藏
                  </Button>
                </div>
              </div>
              <ScrollArea ref={subtitleListRef as any} className="flex-1">
                <Stagger className="p-4 space-y-2">
                  {sentences.map((sentence, index) => (
                    <div
                      key={sentence.id}
                      data-sentence-index={index}
                      onClick={() => handleSentenceClick(sentence)}
                      className={cn(
                        'p-3 rounded-lg cursor-pointer transition-all',
                        index === currentSentenceIndex
                          ? 'bg-primary/10 border-2 border-primary'
                          : 'hover:bg-muted'
                      )}
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-muted-foreground shrink-0 mt-1">
                          {formatTime(sentence.start)}
                        </span>
                        <div className="flex-1">
                          {(subtitleMode === 'both' || subtitleMode === 'en') && (
                            <p className={cn(
                              'mb-1',
                              index === currentSentenceIndex && 'font-medium'
                            )}>
                              {(() => {
                                const words = sentence.words
                                let result: React.ReactNode[] = []
                                let lastIndex = 0

                                words.forEach((word, idx) => {
                                  if (word.charStart > lastIndex) {
                                    result.push(
                                      <span key={`text-${idx}`}>
                                        {sentence.textEn.slice(lastIndex, word.charStart)}
                                      </span>
                                    )
                                  }
                                  result.push(
                                    <span
                                      key={`word-${idx}`}
                                      className={cn(
                                        'cursor-pointer hover:text-primary',
                                        index === currentSentenceIndex && idx === currentWordIndex
                                          && 'text-primary font-bold',
                                        word.isFavorited && 'underline decoration-primary'
                                      )}
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleWordClick(word, sentence)
                                      }}
                                    >
                                      {sentence.textEn.slice(word.charStart, word.charEnd)}
                                    </span>
                                  )
                                  lastIndex = word.charEnd
                                })

                                if (lastIndex < sentence.textEn.length) {
                                  result.push(
                                    <span key="end">{sentence.textEn.slice(lastIndex)}</span>
                                  )
                                }

                                return result
                              })()}
                            </p>
                          )}
                          {(subtitleMode === 'both' || subtitleMode === 'zh') && sentence.textZh && (
                            <p className="text-sm text-muted-foreground">
                              {sentence.textZh}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="shrink-0"
                          onClick={(e) => toggleSentenceFavorite(sentence, e)}
                        >
                          <Star
                            className={cn(
                              'h-4 w-4',
                              sentence.isFavorited && 'fill-warning text-warning'
                            )}
                          />
                        </Button>
                      </div>
                    </div>
                  ))}
                </Stagger>
              </ScrollArea>
            </Card>
          </FadeIn>
        </div>
      </main>

      {/* Dictionary Dialog */}
      <Dialog open={showDictionary} onOpenChange={setShowDictionary}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedWord}
              {dictionaryEntry?.phonetic && (
                <span className="text-sm text-muted-foreground font-normal">
                  {dictionaryEntry.phonetic}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {dictionaryEntry?.definitions ? (
              <div className="space-y-2">
                {dictionaryEntry.definitions.map((def: any, idx: number) => (
                  <div key={idx} className="flex gap-2">
                    <Badge variant="outline">{def.pos}</Badge>
                    <span>{def.meaning}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">未找到释义</p>
            )}
            <Button
              onClick={addWordToFavorites}
              disabled={isWordFavorited}
              className="w-full"
            >
              <Star className={cn('h-4 w-4 mr-2', isWordFavorited && 'fill-warning text-warning')} />
              {isWordFavorited ? '已在生词本中' : '加入生词本'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

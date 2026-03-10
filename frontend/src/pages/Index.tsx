// Home Page - Video List
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { videoApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FadeIn, Stagger } from '@/components/MotionPrimitives'
import {
  Search,
  Play,
  Clock,
  Lock,
  User,
} from 'lucide-react'

// 格式化时长
const formatDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
}

export default function Index() {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [difficultyId, setDifficultyId] = useState<string>('')
  const [page, setPage] = useState(1)

  // 获取视频列表
  const { data, isLoading } = useQuery({
    queryKey: ['videos', { page, search, categoryId, difficultyId }],
    queryFn: () => videoApi.getList({
      page,
      pageSize: 20,
      search: search || undefined,
      categoryId: categoryId ? Number(categoryId) : undefined,
      difficultyId: difficultyId ? Number(difficultyId) : undefined,
    }),
  })

  // 获取分类列表（简化版，实际应从API获取）
  const categories = [
    { id: 1, name: 'TED演讲' },
    { id: 2, name: '美剧片段' },
    { id: 3, name: 'BBC新闻' },
    { id: 4, name: '生活Vlog' },
  ]

  const difficulties = [
    { id: 1, name: '初级', level: 1 },
    { id: 2, name: '中级', level: 2 },
    { id: 3, name: '高级', level: 3 },
  ]

  const videos = data?.data.data.list || []
  const pagination = data?.data.data.pagination

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
  }

  const handleVideoClick = (video: { id: number; isFree: boolean }) => {
    if (!video.isFree && !isAuthenticated) {
      navigate('/login')
      return
    }
    navigate(`/video/${video.id}`)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Play className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">VTT English</span>
          </Link>

          <nav className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <Link to="/favorites">
                  <Button variant="ghost">我的收藏</Button>
                </Link>
                <Link to="/profile">
                  <Button variant="ghost" className="gap-2">
                    <User className="h-4 w-4" />
                    {user?.username}
                  </Button>
                </Link>
              </>
            ) : (
              <Link to="/login">
                <Button>登录</Button>
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-muted/50 to-background py-12 md:py-16">
        <div className="container">
          <FadeIn>
            <h1 className="text-4xl md:text-5xl font-bold text-center mb-4">
              沉浸式英语听读学习
            </h1>
            <p className="text-xl text-muted-foreground text-center mb-8 max-w-2xl mx-auto">
              通过真实语境视频 + 单词级高亮 + 即点即查，让英语学习更高效
            </p>
          </FadeIn>

          {/* Search & Filter */}
          <form onSubmit={handleSearch} className="max-w-3xl mx-auto">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="搜索视频标题..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="w-full md:w-40">
                  <SelectValue placeholder="分类" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">全部分类</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={difficultyId} onValueChange={setDifficultyId}>
                <SelectTrigger className="w-full md:w-32">
                  <SelectValue placeholder="难度" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">全部难度</SelectItem>
                  {difficulties.map((diff) => (
                    <SelectItem key={diff.id} value={diff.id.toString()}>
                      {diff.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit">搜索</Button>
            </div>
          </form>
        </div>
      </section>

      {/* Video Grid */}
      <section className="py-12">
        <div className="container">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="aspect-video bg-muted animate-pulse" />
                  <CardContent className="p-4">
                    <div className="h-4 bg-muted rounded animate-pulse mb-2" />
                    <div className="h-3 bg-muted rounded animate-pulse w-2/3" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">暂无视频</p>
            </div>
          ) : (
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {videos.map((video) => (
                <Card
                  key={video.id}
                  className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow group"
                  onClick={() => handleVideoClick(video)}
                >
                  {/* Cover */}
                  <div className="relative aspect-video bg-muted">
                    {video.coverUrl ? (
                      <img
                        src={video.coverUrl}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Play className="h-12 w-12 text-muted-foreground/30" />
                      </div>
                    )}

                    {/* Duration */}
                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                      {formatDuration(video.durationMs)}
                    </div>

                    {/* Free Badge */}
                    {video.isFree && (
                      <Badge className="absolute top-2 left-2 bg-success text-success-foreground">
                        免费
                      </Badge>
                    )}

                    {/* Lock for non-free */}
                    {!video.isFree && !isAuthenticated && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Lock className="h-8 w-8 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <CardContent className="p-4">
                    <h3 className="font-semibold line-clamp-2 mb-2">{video.title}</h3>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      {video.category && (
                        <Badge variant="secondary">{video.category.name}</Badge>
                      )}
                      {video.difficulty && (
                        <Badge variant="outline">{video.difficulty.name}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{formatDuration(video.durationMs)}</span>
                      <span>·</span>
                      <span>{video.viewCount} 次观看</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </Stagger>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <Button
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >
                上一页
              </Button>
              <span className="flex items-center px-4 text-sm text-muted-foreground">
                第 {page} / {pagination.totalPages} 页
              </span>
              <Button
                variant="outline"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                下一页
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

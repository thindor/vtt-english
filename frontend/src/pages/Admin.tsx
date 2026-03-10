// Admin Dashboard Page
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FadeIn, Stagger } from '@/components/MotionPrimitives'
import {
  ArrowLeft,
  Users,
  Video,
  BookOpen,
  Settings,
  Plus,
  Edit,
  Trash2,
  Shield,
  UserX,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

export default function Admin() {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const queryClient = useQueryClient()

  // Check admin access
  if (!isAuthenticated || user?.role !== 'ADMIN') {
    navigate('/')
    return null
  }

  // Fetch dashboard stats
  const { data: statsData } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: () => adminApi.getDashboard(),
  })

  // Fetch pending users
  const { data: pendingUsersData, isLoading: pendingLoading } = useQuery({
    queryKey: ['adminUsers', 'PENDING'],
    queryFn: () => adminApi.getUsers({ status: 'PENDING', pageSize: 50 }),
  })

  // Fetch all users
  const { data: allUsersData, isLoading: usersLoading } = useQuery({
    queryKey: ['adminUsers', 'ALL'],
    queryFn: () => adminApi.getUsers({ pageSize: 100 }),
  })

  // Fetch videos
  const { data: videosData, isLoading: videosLoading } = useQuery({
    queryKey: ['adminVideos'],
    queryFn: () => adminApi.getVideos({ pageSize: 100 }),
  })

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ['adminCategories'],
    queryFn: () => adminApi.getCategories(),
  })

  // Fetch difficulties
  const { data: difficultiesData } = useQuery({
    queryKey: ['adminDifficulties'],
    queryFn: () => adminApi.getDifficulties(),
  })

  // Fetch config
  const { data: configData } = useQuery({
    queryKey: ['adminConfig'],
    queryFn: () => adminApi.getConfig(),
  })

  // Mutations
  const approveMutation = useMutation({
    mutationFn: ({ userId, months }: { userId: number; months: number }) =>
      adminApi.approveUser(userId, months),
    onSuccess: () => {
      toast.success('审核通过')
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
      queryClient.invalidateQueries({ queryKey: ['adminDashboard'] })
    },
    onError: (error: any) => toast.error(error.response?.data?.message || '操作失败'),
  })

  const rejectMutation = useMutation({
    mutationFn: (userId: number) => adminApi.rejectUser(userId),
    onSuccess: () => {
      toast.success('已驳回')
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
    },
  })

  const banMutation = useMutation({
    mutationFn: (userId: number) => adminApi.banUser(userId),
    onSuccess: () => {
      toast.success('已封禁')
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
    },
  })

  const unbanMutation = useMutation({
    mutationFn: (userId: number) => adminApi.unbanUser(userId),
    onSuccess: () => {
      toast.success('已解封')
      queryClient.invalidateQueries({ queryKey: ['adminUsers'] })
    },
  })

  const deleteCategoryMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteCategory(id),
    onSuccess: () => {
      toast.success('分类已删除')
      queryClient.invalidateQueries({ queryKey: ['adminCategories'] })
    },
    onError: (error: any) => toast.error(error.response?.data?.message || '删除失败'),
  })

  const deleteDifficultyMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteDifficulty(id),
    onSuccess: () => {
      toast.success('难度标签已删除')
      queryClient.invalidateQueries({ queryKey: ['adminDifficulties'] })
    },
  })

  const [config, setConfig] = useState<Record<string, string>>({})

  useEffect(() => {
    if (configData?.data.data) {
      setConfig(configData.data.data)
    }
  }, [configData])

  const handleSaveConfig = async () => {
    try {
      await adminApi.updateConfig(config)
      toast.success('设置已保存')
    } catch (error) {
      toast.error('保存失败')
    }
  }

  const stats = statsData?.data.data
  const pendingUsers = pendingUsersData?.data.data?.list || []
  const allUsers = allUsersData?.data.data?.list || []
  const videos = videosData?.data.data?.list || []
  const categories = categoriesData?.data.data || []
  const difficulties = difficultiesData?.data.data || []

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('zh-CN')
  }

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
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
          <h1 className="font-semibold flex items-center gap-2">
            <Shield className="h-4 w-4" />
            管理后台
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6">
        <Tabs defaultValue="dashboard">
          <TabsList className="mb-6">
            <TabsTrigger value="dashboard">仪表盘</TabsTrigger>
            <TabsTrigger value="users">用户管理</TabsTrigger>
            <TabsTrigger value="videos">视频管理</TabsTrigger>
            <TabsTrigger value="categories">分类管理</TabsTrigger>
            <TabsTrigger value="settings">系统设置</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard">
            <FadeIn>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-primary/10">
                        <Users className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
                        <p className="text-sm text-muted-foreground">注册用户</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-warning/10">
                        <Users className="h-6 w-6 text-warning" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.pendingUsers || 0}</p>
                        <p className="text-sm text-muted-foreground">待审核用户</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-success/10">
                        <Video className="h-6 w-6 text-success" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totalVideos || 0}</p>
                        <p className="text-sm text-muted-foreground">已上架视频</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-info/10">
                        <BookOpen className="h-6 w-6 text-info" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{stats?.totalDictionaryWords || 0}</p>
                        <p className="text-sm text-muted-foreground">词典词条</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Pending Users */}
              <Card>
                <CardHeader>
                  <CardTitle>待审核用户</CardTitle>
                  <CardDescription>新注册用户需要审核通过后才能使用平台</CardDescription>
                </CardHeader>
                <CardContent>
                  {pendingUsers.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">暂无待审核用户</p>
                  ) : (
                    <ScrollArea className="h-96">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>用户名</TableHead>
                            <TableHead>邮箱</TableHead>
                            <TableHead>注册时间</TableHead>
                            <TableHead>操作</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingUsers.map((u: any) => (
                            <TableRow key={u.id}>
                              <TableCell>{u.username}</TableCell>
                              <TableCell>{u.email}</TableCell>
                              <TableCell>{formatDate(u.createdAt)}</TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  <Select
                                    onValueChange={(value) => approveMutation.mutate({ userId: u.id, months: parseInt(value) })}
                                  >
                                    <SelectTrigger className="w-32">
                                      <SelectValue placeholder="通过" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="3">3个月</SelectItem>
                                      <SelectItem value="6">6个月</SelectItem>
                                      <SelectItem value="12">12个月</SelectItem>
                                      <SelectItem value="24">24个月</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => rejectMutation.mutate(u.id)}
                                  >
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </FadeIn>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>用户管理</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[60vh]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>用户名</TableHead>
                        <TableHead>邮箱</TableHead>
                        <TableHead>状态</TableHead>
                        <TableHead>注册时间</TableHead>
                        <TableHead>有效期</TableHead>
                        <TableHead>操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allUsers.map((u: any) => (
                        <TableRow key={u.id}>
                          <TableCell>{u.username}</TableCell>
                          <TableCell>{u.email}</TableCell>
                          <TableCell>
                            <Badge variant={u.status === 'APPROVED' ? 'default' : u.status === 'BANNED' ? 'destructive' : 'secondary'}>
                              {u.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(u.createdAt)}</TableCell>
                          <TableCell>{u.expiresAt ? formatDate(u.expiresAt) : '-'}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              {u.status === 'BANNED' ? (
                                <Button size="sm" variant="outline" onClick={() => unbanMutation.mutate(u.id)}>
                                  解封
                                </Button>
                              ) : u.status === 'APPROVED' && u.role !== 'ADMIN' ? (
                                <Button size="sm" variant="outline" onClick={() => banMutation.mutate(u.id)}>
                                  <UserX className="h-4 w-4" />
                                </Button>
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Videos Tab */}
          <TabsContent value="videos">
            <Card>
              <CardHeader>
                <CardTitle>视频管理</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[60vh]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>标题</TableHead>
                        <TableHead>分类</TableHead>
                        <TableHead>难度</TableHead>
                        <TableHead>时长</TableHead>
                        <TableHead>免费</TableHead>
                        <TableHead>观看</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {videos.map((v: any) => (
                        <TableRow key={v.id}>
                          <TableCell className="max-w-[200px] truncate">{v.title}</TableCell>
                          <TableCell>{v.category?.name || '-'}</TableCell>
                          <TableCell>{v.difficulty?.name || '-'}</TableCell>
                          <TableCell>{formatDuration(v.durationMs)}</TableCell>
                          <TableCell>
                            <Badge variant={v.isFree ? 'default' : 'secondary'}>
                              {v.isFree ? '免费' : '付费'}
                            </Badge>
                          </TableCell>
                          <TableCell>{v.viewCount}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>分类管理</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {categories.map((cat: any) => (
                      <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border">
                        <span>{cat.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">{cat.videoCount} 个视频</span>
                          <Button variant="ghost" size="sm" onClick={() => deleteCategoryMutation.mutate(cat.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>难度标签</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {difficulties.map((diff: any) => (
                      <div key={diff.id} className="flex items-center justify-between p-3 rounded-lg border">
                        <div>
                          <span>{diff.name}</span>
                          <span className="text-sm text-muted-foreground ml-2">Level {diff.level}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">{diff.videoCount} 个视频</span>
                          <Button variant="ghost" size="sm" onClick={() => deleteDifficultyMutation.mutate(diff.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>系统设置</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>站点名称</Label>
                  <Input
                    value={config.siteName || ''}
                    onChange={(e) => setConfig({ ...config, siteName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>版权信息</Label>
                  <Input
                    value={config.copyright || ''}
                    onChange={(e) => setConfig({ ...config, copyright: e.target.value })}
                  />
                </div>
                <Button onClick={handleSaveConfig}>保存设置</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

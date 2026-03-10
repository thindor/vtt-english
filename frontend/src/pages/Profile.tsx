// Profile Page - 个人中心
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FadeIn } from '@/components/MotionPrimitives'
import {
  ArrowLeft,
  User,
  Star,
  Clock,
  Shield,
  LogOut,
} from 'lucide-react'
import { toast } from 'sonner'

export default function Profile() {
  const navigate = useNavigate()
  const { user, logout, isAuthenticated } = useAuth()

  // Redirect if not authenticated
  if (!isAuthenticated || !user) {
    navigate('/login')
    return null
  }

  const handleLogout = () => {
    logout()
    toast.success('已退出登录')
    navigate('/')
  }

  const formatDate = (date: string | Date | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('zh-CN')
  }

  const getStatusBadge = () => {
    switch (user.status) {
      case 'APPROVED':
        return <Badge className="bg-success text-success-foreground">已认证</Badge>
      case 'PENDING':
        return <Badge variant="secondary">待审核</Badge>
      case 'REJECTED':
        return <Badge variant="destructive">已驳回</Badge>
      case 'BANNED':
        return <Badge variant="destructive">已封禁</Badge>
      default:
        return <Badge variant="secondary">{user.status}</Badge>
    }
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
          <h1 className="font-semibold">个人中心</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-6 max-w-2xl">
        <FadeIn>
          <Card className="mb-6">
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
                  <User className="h-8 w-8 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="text-xl">{user.username}</CardTitle>
                  <CardDescription>{user.email}</CardDescription>
                  <div className="flex items-center gap-2 mt-2">
                    {getStatusBadge()}
                    {user.role === 'ADMIN' && (
                      <Badge variant="outline">
                        <Shield className="h-3 w-3 mr-1" />
                        管理员
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          {/* Stats */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">学习统计</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                  <Star className="h-6 w-6 text-warning" />
                  <div>
                    <p className="text-2xl font-bold">{user._count?.wordFavorites || 0}</p>
                    <p className="text-sm text-muted-foreground">收藏生词</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
                  <Star className="h-6 w-6 text-warning" />
                  <div>
                    <p className="text-2xl font-bold">{user._count?.sentenceFavorites || 0}</p>
                    <p className="text-sm text-muted-foreground">收藏金句</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Info */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">账户信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">注册时间</span>
                <span>{formatDate(user.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">审核通过时间</span>
                <span>{formatDate(user.approvedAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">会员有效期</span>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {user.expiresAt
                      ? formatDate(user.expiresAt)
                      : '永久有效'}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">最后登录</span>
                <span>{formatDate(user.lastLoginAt)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick Links */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg">快捷入口</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/favorites')}
              >
                <Star className="h-4 w-4 mr-2" />
                我的收藏
              </Button>
              {user.role === 'ADMIN' && (
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => navigate('/admin')}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  管理后台
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Logout */}
          <Button
            variant="destructive"
            className="w-full"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            退出登录
          </Button>
        </FadeIn>
      </main>
    </div>
  )
}

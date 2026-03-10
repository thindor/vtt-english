# VTT English - 沉浸式英语听读学习平台

<p align="center">
  <img src="docs/posters/app/app-poster.png" alt="VTT English" width="600">
</p>

## 📖 项目简介

VTT English 是一个高品质、沉浸式英语视听学习平台，对标顶尖语料库软件。通过"视频真实语境 + 单词级动态高亮 + 单句精听 + 即点即查 + 词句双收藏"的闭环功能，帮助英语学习者提供最高效的听力提升与语料积累体验。

### ✨ 核心特性

- 🎬 **真实语境视频** - 精选TED演讲、美剧片段、BBC新闻等原版视频
- 🎤 **卡拉OK式高亮** - 单词级别动态高亮，跟读更直观
- 🔁 **单句循环精听** - 一键循环播放当前句子，深度磨练听力
- 📖 **即点即查词典** - 点击任意单词立即查词，支持词形还原
- ⭐ **词句双收藏** - 生词本 + 金句本，构建个人语料库
- 📱 **响应式设计** - PC/iPad左右分栏，移动端流式布局

---

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| **前端** | React 19 + Vite + TailwindCSS + shadcn/ui |
| **后端** | Express + TypeScript + Prisma ORM |
| **数据库** | PostgreSQL |
| **认证** | JWT Token |
| **存储** | 本地文件存储 / 阿里云OSS（可选） |

---

## 📁 项目结构

```
vtt-english/
├── frontend/                # 前端项目
│   ├── src/
│   │   ├── components/      # UI组件
│   │   ├── pages/           # 页面组件
│   │   ├── hooks/           # 自定义Hooks
│   │   ├── lib/             # 工具库 & API客户端
│   │   └── index.css        # 全局样式
│   └── package.json
│
├── backend/                 # 后端项目
│   ├── src/
│   │   ├── modules/         # 业务模块
│   │   │   ├── auth.ts      # 用户认证
│   │   │   ├── video.ts     # 视频管理
│   │   │   ├── dictionary.ts# 词典&收藏
│   │   │   └── admin.ts     # 管理后台
│   │   ├── types/           # 类型定义
│   │   ├── config/          # 配置文件
│   │   └── middleware/      # 中间件
│   ├── prisma/
│   │   └── schema.prisma    # 数据库模型
│   └── package.json
│
├── docs/                    # 文档
│   └── product/
│       └── features.md      # 功能需求文档
│
└── README.md
```

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18
- pnpm >= 8
- PostgreSQL >= 14

### 安装步骤

```bash
# 1. 克隆项目
git clone https://github.com/thindor/vtt-english.git
cd vtt-english

# 2. 安装依赖
pnpm install

# 3. 配置环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env 填写数据库连接信息

# 4. 初始化数据库
cd backend
pnpm prisma migrate dev
pnpm prisma generate

# 5. 启动开发服务器
# 后端 (端口 3000)
pnpm dev

# 前端 (端口 5173)
cd ../frontend
pnpm dev
```

### 访问地址

- 前端：http://localhost:5173
- 后端API：http://localhost:3000/api

---

## 📚 功能模块

### 用户端功能

| 模块 | 功能说明 |
|------|----------|
| **首页** | 视频卡片展示、分类筛选、关键词搜索 |
| **播放器** | 视频播放、卡拉OK高亮、单句循环、即点即查 |
| **生词本** | 收藏的单词列表、搜索、排序、CSV导出 |
| **金句本** | 收藏的句子列表、回溯播放、CSV导出 |
| **个人中心** | 用户信息、学习统计、账号管理 |

### 管理后台功能

| 模块 | 功能说明 |
|------|----------|
| **仪表盘** | 用户统计、视频统计、词库统计 |
| **用户管理** | 审核用户、设置有效期、封禁账号 |
| **视频管理** | 上传视频、编辑元数据、字幕管理 |
| **分类管理** | 分类增删改查、难度标签管理 |
| **系统设置** | 站点名称、Logo、版权信息配置 |

---

## 🎮 核心功能演示

### 卡拉OK单词高亮

播放器实时跟踪当前发音的单词，高亮显示，如同卡拉OK般直观：

```typescript
// 根据视频currentTime计算当前高亮单词
const getCurrentWordIndex = (words: Word[], currentTime: number) => {
  return words.findIndex(
    w => currentTime >= w.start / 1000 && currentTime < w.end / 1000
  );
};
```

### 即点即查词典

点击字幕中的任意单词，视频自动暂停并弹出词典卡片：

```typescript
// 清理单词（去除标点）
const cleanWord = (word: string): string => {
  return word.toLowerCase().replace(/[^a-z'-]/g, '');
};

// 词形还原（snoozing -> snooze）
const getLemma = (word: string): string => {
  // 支持复数、过去式、进行时等变形
};
```

### 断点续播

自动记录观看进度，下次打开继续播放：

```typescript
// 离开页面时保存进度
window.addEventListener('beforeunload', () => {
  saveProgress(videoId, video.currentTime);
});
```

---

## 🗄️ 数据库模型

### 核心实体

```
┌─────────────┐     ┌─────────────────┐     ┌──────────────┐
│   videos    │────<│ video_sentences │>────│ video_words  │
│             │     │                 │     │              │
│ - title     │     │ - textEn/textZh │     │ - text       │
│ - videoPath │     │ - startMs/endMs │     │ - lemma      │
│ - isFree    │     │ - sequence      │     │ - startMs    │
└─────────────┘     └─────────────────┘     └──────────────┘
       │                                            │
       │     ┌─────────────┐     ┌────────────────┐ │
       └────>│   users     │────<│ user_word_     │<┘
             │             │     │ favorites      │
             │ - email     │     │                │
             │ - status    │     │ - word         │
             │ - expiresAt │     │ - sourceText   │
             └─────────────┘     └────────────────┘
```

---

## 🔧 配置说明

### 环境变量

```env
# 后端配置 (backend/.env)
NODE_ENV=development
PORT=3000
API_PREFIX=/api

# 数据库
DATABASE_URL="postgresql://user:password@localhost:5432/vtt_english"

# JWT
JWT_SECRET=your-super-secret-key-change-in-production

# CORS
CORS_ORIGIN=http://localhost:5173
```

### 存储配置

系统支持两种存储方式：

1. **本地存储**（默认）- 视频文件存储在服务器本地
2. **阿里云OSS** - 可在管理后台配置切换

---

## 📦 部署文档

详细部署说明请参阅 [DEPLOYMENT.md](./DEPLOYMENT.md)

---

## 🤝 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

---

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

---

## 🙏 致谢

- [shadcn/ui](https://ui.shadcn.com/) - 精美的UI组件库
- [Prisma](https://www.prisma.io/) - 现代化的数据库ORM
- [TailwindCSS](https://tailwindcss.com/) - 实用优先的CSS框架

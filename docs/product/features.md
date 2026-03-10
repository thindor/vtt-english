# 沉浸式英语听读学习平台 - 产品功能文档

## 一、产品概述

### 1.1 产品愿景

打造一个高品质、沉浸式英语视听学习平台。通过"视频真实语境 + 单词级动态高亮 + 单句精听 + 即点即查 + 词句双收藏"的闭环功能，帮助英语学习者提供最高效的听力提升与语料积累体验。

### 1.2 目标用户

希望通过看真实语境视频（如 TED、美剧、Vlog、新闻）提升听力、积累地道词汇和句型的英语学习者。

### 1.3 核心价值主张

**"真实语境 + 精准控制 = 高效习得"**

- 真实语境：精选原版视频，而非人工配音
- 精准控制：单句循环、单词高亮、点击查词
- 高效习得：词句双收藏，构建个人语料库

---

## 二、功能模块

### 2.1 账号与准入模块

#### 功能描述
- **游客限制**：未登录用户只能播放标记为 `[免费]` 的视频
- **注册审核制**：用户注册后需管理员审核，审核时可设置有效期（3/6/12/24个月）
- **权限分层**：
  - 游客：浏览首页，播放免费视频
  - 待审核用户：仅能登录，无法访问付费内容
  - 正式会员：解锁全部视频、收藏功能、个人中心

#### 用户故事
> 作为一个学习者，我希望通过邀请注册获得平台访问权限，以便系统地学习英语。

---

### 2.2 首页与发现模块

#### 功能描述
- **视频卡片展示**：封面图、标题、时长、难度标签、分类标签
- **筛选功能**：按分类筛选（演讲、电影、日常等）
- **搜索功能**：标题关键字搜索
- **免费标识**：清晰标记免费视频供游客试学

#### 页面布局
- PC/iPad：多列网格布局，卡片悬停放大效果
- 移动端：单列卡片流，支持下拉刷新

---

### 2.3 核心播放器模块 👑

#### 2.3.1 PC/iPad端布局（左右分栏）

**左侧 - 视频专注区**
- 视频播放窗口（16:9比例）
- 进度条（带时间戳标记）
- 当前句子专注显示区（大字号，双语）
- 核心控制台：单句循环、上一句/下一句、倍速、重播本句

**右侧 - 全局字幕流**
- 所有句子垂直排列
- 当前句自动高亮 + 居中滚动
- 单词级卡拉OK高亮（当前发音单词加亮）
- 点击句子跳转播放
- 收藏按钮（⭐）

#### 2.3.2 移动端布局（纵向流式）

- **顶部固定**：视频画面 + 进度条
- **中间滚动**：字幕卡片流，支持手势滑动
- **底部悬浮台**：毛玻璃效果，大播放键、倍速、单句循环、双语切换

#### 2.3.3 即点即查

- 点击任意英文单词 → 视频暂停 → 弹出词典卡片
- 词典展示：单词、音标、多词性中文释义
- 收藏功能：加入生词本，字幕中显示已收藏标记

#### 2.3.4 核心交互

- **断点续播**：记录每个视频的观看进度
- **单句循环**：重复播放当前句子
- **倍速播放**：0.5x ~ 2x
- **双语/纯英/纯中切换**：字幕显示模式

---

### 2.4 个人中心模块

#### 我的生词本
- 列表展示：单词、音标、中文释义
- 排序：收藏时间倒序 / 首字母A-Z
- 搜索、分页、CSV导出
- 移除单条记录
- 全站字幕同步标记已收藏单词

#### 我的金句本
- 列表展示：英文原句 + 中文翻译
- 回溯功能：点击跳转原视频播放
- 搜索、分页、CSV导出
- 移除单条记录

---

## 三、管理后台模块

### 3.1 仪表盘
- 注册用户总数
- 待审核用户数（红点提示）
- 已上架视频数
- 本地词库词条总量

### 3.2 系统设置
- 站点名称
- 站点Logo上传
- 版权信息配置

### 3.3 存储配置
- 存储策略切换（本地 / 云端OSS）
- 视频保存路径
- 单文件大小限制
- 云存储配置（AccessKey、Bucket等）

### 3.4 分类与标签管理
- 一级分类增删改查
- 难度标签管理
- 删除保护：分类下有视频时禁止删除

### 3.5 用户管理
- 待审核列表 → 通过/驳回
- 正式用户列表 → 重置密码、封禁账号

### 3.6 视频管理
- 视频上传（支持HTTP 206切片播放）
- 元数据编辑：标题、分类、难度、封面、免费标记
- 字幕管理：
  - 手动上传JSON字幕
  - AI生成字幕（Whisper API）
  - 在线编辑器微调

### 3.7 词库管理
- 离线词库导入（CSV/SQL）
- 默认内置词库一键导入
- 词库增删改查

---

## 四、数据模型

### 核心实体

```
users                 - 用户表
videos                - 视频表
video_sentences       - 句子级字幕表
video_words           - 单词级字幕表
categories            - 分类表
difficulty_levels     - 难度标签表
user_word_favorites   - 生词收藏表
user_sentence_favorites - 金句收藏表
dictionary            - 本地词典表
sys_config            - 系统配置表
```

### 关键字段

**videos**
- id, title, description, cover_url, video_path
- duration_ms, is_free, category_id, difficulty_id
- view_count, created_at, updated_at

**video_sentences**
- id, video_id, sequence, start_ms, end_ms
- text_en, text_zh, hash

**video_words**
- id, sentence_id, text, lemma, start_ms, end_ms
- char_start, char_end

**dictionary**
- id, word, lemma, phonetic, definitions (JSON)
- pos_tags (JSON)

---

## 五、API设计

### 用户端API

```
POST /api/auth/register      - 注册
POST /api/auth/login         - 登录
GET  /api/auth/profile       - 获取当前用户信息

GET  /api/videos             - 视频列表（分页、筛选）
GET  /api/videos/:id         - 视频详情 + 字幕数据
GET  /api/videos/:id/progress - 获取播放进度
POST /api/videos/:id/progress - 保存播放进度

POST /api/dictionary/lookup  - 查词（支持词形还原）
POST /api/favorites/words    - 收藏生词
GET  /api/favorites/words    - 生词本列表
DELETE /api/favorites/words/:id - 移除生词

POST /api/favorites/sentences - 收藏金句
GET  /api/favorites/sentences - 金句本列表
DELETE /api/favorites/sentences/:id - 移除金句
```

### 管理端API

```
GET  /api/admin/dashboard    - 仪表盘数据
GET  /api/admin/users        - 用户列表
POST /api/admin/users/:id/approve - 审核通过
POST /api/admin/users/:id/reject  - 审核驳回

GET  /api/admin/videos       - 视频列表
POST /api/admin/videos       - 创建视频
PUT  /api/admin/videos/:id   - 更新视频
DELETE /api/admin/videos/:id - 删除视频

POST /api/admin/videos/:id/subtitles - 上传字幕
POST /api/admin/videos/:id/subtitles/generate - AI生成字幕

GET  /api/admin/categories   - 分类列表
POST /api/admin/categories   - 创建分类

GET  /api/admin/config       - 获取系统配置
PUT  /api/admin/config       - 更新系统配置

POST /api/admin/dictionary/import - 导入词库
GET  /api/admin/dictionary   - 词库列表
```

---

## 六、技术实现要点

### 6.1 卡拉OK高亮实现

```typescript
// 根据currentTime计算当前高亮单词
const getCurrentWordIndex = (words: Word[], currentTime: number) => {
  return words.findIndex(
    w => currentTime >= w.start / 1000 && currentTime < w.end / 1000
  );
};
```

### 6.2 单句循环实现

```typescript
video.addEventListener('timeupdate', () => {
  if (isLoopingSentence && video.currentTime >= currentSentence.end / 1000) {
    video.currentTime = currentSentence.start / 1000;
  }
});
```

### 6.3 断点续播

```typescript
// 离开页面时保存进度
window.addEventListener('beforeunload', () => {
  saveProgress(videoId, video.currentTime);
});

// 进入页面时恢复进度
useEffect(() => {
  const progress = await getProgress(videoId);
  video.currentTime = progress.currentTime;
}, []);
```

### 6.4 视频切片播放

后端需支持HTTP 206 Partial Content：

```typescript
// Express示例
app.get('/videos/:id/stream', (req, res) => {
  const range = req.headers.range;
  const videoPath = getVideoPath(req.params.id);
  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
    });

    fs.createReadStream(videoPath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    });
    fs.createReadStream(videoPath).pipe(res);
  }
});
```

---

## 七、开发优先级

### P0 - 核心功能（MVP）
1. 用户注册/登录/审核
2. 视频列表与播放
3. 字幕显示与卡拉OK高亮
4. 即点即查词典
5. 生词/金句收藏
6. 管理后台基础功能

### P1 - 增强功能
1. 断点续播
2. 单句循环
3. CSV导出
4. 视频切片播放

### P2 - 未来扩展
1. AI字幕生成
2. 云存储支持
3. 移动端优化

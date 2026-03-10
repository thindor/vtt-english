# VTT English 部署文档

本文档详细说明如何将 VTT English 项目部署到生产环境。

---

## 📋 目录

- [系统要求](#系统要求)
- [部署架构](#部署架构)
- [本地开发部署](#本地开发部署)
- [生产环境部署](#生产环境部署)
- [Docker 部署](#docker-部署)
- [数据库配置](#数据库配置)
- [Nginx 配置](#nginx-配置)
- [常见问题](#常见问题)

---

## 系统要求

### 最低配置
- **CPU**: 2核
- **内存**: 4GB RAM
- **存储**: 20GB SSD
- **操作系统**: Ubuntu 20.04+ / CentOS 7+ / macOS 11+

### 软件依赖
- **Node.js**: v18.x 或更高
- **pnpm**: v8.x 或更高
- **PostgreSQL**: v14.x 或更高
- **Nginx**: v1.18+ (可选，用于生产环境反向代理)

---

## 部署架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户请求                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Nginx (反向代理)                          │
│                  - SSL 终结                                  │
│                  - 静态文件服务                              │
│                  - 负载均衡                                  │
└─────────────────────────────────────────────────────────────┘
                     │                    │
                     ▼                    ▼
        ┌──────────────────┐    ┌──────────────────┐
        │   Frontend       │    │   Backend        │
        │   (静态文件)      │    │   (Express API)  │
        │   Port: 5173     │    │   Port: 3000     │
        └──────────────────┘    └──────────────────┘
                     │                    │
                     └──────────┬─────────┘
                                ▼
                    ┌──────────────────┐
                    │   PostgreSQL     │
                    │   Port: 5432     │
                    └──────────────────┘
```

---

## 本地开发部署

### 1. 克隆项目

```bash
git clone https://github.com/thindor/vtt-english.git
cd vtt-english
```

### 2. 安装依赖

```bash
# 安装 pnpm (如果未安装)
npm install -g pnpm

# 安装所有依赖
pnpm install

# 或分别安装
cd backend && pnpm install
cd ../frontend && pnpm install
```

### 3. 配置环境变量

```bash
# 后端配置
cd backend
cp .env.example .env
```

编辑 `backend/.env`:

```env
NODE_ENV=development
PORT=3000
API_PREFIX=/api

# 数据库
DATABASE_URL="postgresql://postgres:password@localhost:5432/vtt_english"

# JWT 密钥 (生产环境请使用强密钥)
JWT_SECRET=your-super-secret-key-at-least-32-characters

# CORS
CORS_ORIGIN=http://localhost:5173
```

### 4. 初始化数据库

```bash
cd backend

# 生成 Prisma Client
pnpm prisma generate

# 运行数据库迁移
pnpm prisma migrate dev

# (可选) 查看数据库
pnpm prisma studio
```

### 5. 创建管理员账号

使用 Prisma Studio 或直接插入数据库：

```sql
-- 密码是 "admin123" 的 bcrypt hash
INSERT INTO "User" (email, username, password, role, status, "createdAt", "updatedAt")
VALUES (
  'admin@example.com',
  'admin',
  '$2a$10$YourBcryptHashHere',
  'ADMIN',
  'APPROVED',
  NOW(),
  NOW()
);
```

### 6. 启动开发服务器

```bash
# 终端1: 启动后端
cd backend
pnpm dev

# 终端2: 启动前端
cd frontend
pnpm dev
```

访问:
- 前端: http://localhost:5173
- 后端API: http://localhost:3000/api

---

## 生产环境部署

### 1. 构建生产版本

```bash
# 构建后端
cd backend
pnpm build

# 构建前端
cd ../frontend
pnpm build
```

构建产物:
- 后端: `backend/dist/`
- 前端: `frontend/dist/`

### 2. 配置生产环境变量

编辑 `backend/.env`:

```env
NODE_ENV=production
PORT=3000
API_PREFIX=/api

DATABASE_URL="postgresql://vtt_user:secure_password@localhost:5432/vtt_english"

JWT_SECRET=your-production-secret-key-at-least-64-characters-long

CORS_ORIGIN=https://your-domain.com
```

### 3. 使用 PM2 管理进程

```bash
# 安装 PM2
npm install -g pm2

# 启动后端服务
cd backend
pm2 start dist/index.js --name vtt-backend

# 查看状态
pm2 status

# 设置开机自启
pm2 startup
pm2 save
```

### 4. 使用 systemd 服务 (可选)

创建服务文件 `/etc/systemd/system/vtt-backend.service`:

```ini
[Unit]
Description=VTT English Backend API
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/vtt-english/backend
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable vtt-backend
sudo systemctl start vtt-backend
```

---

## Docker 部署

### 1. 创建 Dockerfile

**backend/Dockerfile**:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# 安装 pnpm
RUN npm install -g pnpm

# 复制依赖文件
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma/

# 安装依赖
RUN pnpm install --frozen-lockfile

# 复制源代码
COPY . .

# 生成 Prisma Client
RUN pnpm prisma generate

# 构建
RUN pnpm build

# 暴露端口
EXPOSE 3000

CMD ["node", "dist/index.js"]
```

**frontend/Dockerfile**:

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

RUN npm install -g pnpm

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# 使用 nginx 服务静态文件
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### 2. Docker Compose

**docker-compose.yml**:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_USER: vtt_user
      POSTGRES_PASSWORD: secure_password
      POSTGRES_DB: vtt_english
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U vtt_user -d vtt_english"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    environment:
      NODE_ENV: production
      PORT: 3000
      DATABASE_URL: postgresql://vtt_user:secure_password@postgres:5432/vtt_english
      JWT_SECRET: your-production-secret-key
      CORS_ORIGIN: https://your-domain.com
    ports:
      - "3000:3000"
    depends_on:
      postgres:
        condition: service_healthy

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

### 3. 启动 Docker 服务

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

---

## 数据库配置

### PostgreSQL 安全配置

1. 创建专用用户:

```sql
CREATE USER vtt_user WITH PASSWORD 'secure_password';
CREATE DATABASE vtt_english OWNER vtt_user;
GRANT ALL PRIVILEGES ON DATABASE vtt_english TO vtt_user;
```

2. 限制远程访问 (编辑 `pg_hba.conf`):

```
# 只允许本地连接
host    vtt_english    vtt_user    127.0.0.1/32    scram-sha-256
```

3. 备份数据库:

```bash
# 手动备份
pg_dump -U vtt_user vtt_english > backup_$(date +%Y%m%d).sql

# 定时备份 (crontab)
0 2 * * * pg_dump -U vtt_user vtt_english > /backups/vtt_$(date +\%Y\%m\%d).sql
```

---

## Nginx 配置

### 基本配置

`/etc/nginx/sites-available/vtt-english`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL 证书
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # SSL 配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;

    # 前端静态文件
    root /var/www/vtt-english/frontend/dist;
    index index.html;

    # 前端路由
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 反向代理
    location /api {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 视频文件 (支持 HTTP 206)
    location /uploads/videos {
        alias /var/www/vtt-english/uploads/videos;
        mp4;
        mp4_buffer_size 1m;
        mp4_max_buffer_size 5m;

        # 支持大文件
        client_max_body_size 500M;

        # 支持切片请求
        add_header Accept-Ranges bytes;
    }

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
    gzip_min_length 1000;
}
```

### 启用配置

```bash
# 创建软链接
sudo ln -s /etc/nginx/sites-available/vtt-english /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
```

---

## 常见问题

### 1. 数据库连接失败

```
Error: Can't reach database server at localhost:5432
```

**解决方案**:
- 检查 PostgreSQL 服务状态: `sudo systemctl status postgresql`
- 检查 DATABASE_URL 格式
- 检查防火墙设置

### 2. JWT Token 无效

**解决方案**:
- 确保 JWT_SECRET 在所有实例中一致
- 检查 token 是否过期
- 清除浏览器 localStorage 中的旧 token

### 3. 视频无法播放

**解决方案**:
- 检查视频文件路径
- 确保 Nginx 配置支持 HTTP 206
- 检查文件权限

### 4. 前端路由 404

**解决方案**:
- 确保 Nginx 配置了 `try_files $uri $uri/ /index.html;`
- 重新构建前端: `pnpm build`

### 5. CORS 错误

**解决方案**:
- 检查后端 CORS_ORIGIN 配置
- 确保前端请求地址正确

---

## 🔐 安全建议

1. **定期更新依赖**: `pnpm update`
2. **使用强密码**: JWT_SECRET 至少 64 字符
3. **启用 HTTPS**: 使用 Let's Encrypt 免费证书
4. **限制数据库访问**: 只允许本地连接
5. **定期备份数据库**
6. **配置防火墙**: 只开放 80/443 端口

---

## 📊 监控与日志

### PM2 监控

```bash
pm2 monit
pm2 logs vtt-backend
```

### 系统日志

```bash
# 查看后端日志
journalctl -u vtt-backend -f

# 查看 Nginx 日志
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

---

## 📞 支持

如有问题，请提交 Issue: https://github.com/thindor/vtt-english/issues

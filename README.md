# AI Receipt Tracker PWA

> **极简高效的 AI 收据记账 PWA** — 拍照、选图或系统分享小票/账单截图，2 秒自动识别单笔或多笔消费，一键入库并生成彩色可视化支出看板。
>
> **Minimalist AI Receipt & Expense Tracker PWA** — Snap, upload, or share receipts and billing statements from your phone, extract single or batch expenses in ~2 seconds, and visualize spending with clean interactive charts.

---

## 核心特性（V1 已完成）

- **极速 3 步记账**：支持手机直接拍照、相册选图、桌面拖拽、以及 **PWA 系统级分享（Web Share Target）** 直接唤起 App 识别。
- **单张小票 & 多条账单批量识别**：
  - 单张纸质/电子小票：自动提取商家名称、消费日期、总金额、币种（HKD / CNY / USD）、分类及商品明细数组。
  - 八達通 / 支付宝 / 微信 / 银行账单长截图：一次提取全部消费行，自动跳过充值/转账收入，支持勾选、行内修改与一键批量保存。
  - 低置信度或缺失字段自动高亮提示，方便秒改。
- **前端自动压缩**：上传前通过原生 Canvas 压缩为 WebP（最大 `1024×1920`），显著节省流量并加速 AI 识别。
- **双视觉引擎灵活切换**：通过环境变量 `VISION_PROVIDER` 一行切换 **DeepSeek (`deepseek-flash`, ~2s 极速)** 与 **阿里云百炼 (`qwen-vl-ocr` 超高性价比 / `qwen3.5-omni-flash`)**。
- **安全数据隔离（Supabase + RLS）**：
  - 支持邮箱密码与 Google OAuth 登录，未登录自动跳转登录页。
  - PostgreSQL `expenses` 表与私有 Storage Bucket `receipts` 均启用严格 Row Level Security（`auth.uid() = user_id`），原图通过有时效性的 Signed URL 访问。
- **彩色可视化看板与账单管理**：
  - 支持本月 / 近 30 天 / 全部周期切换，展示总支出（兼容多币种分组）、笔数、笔均消费。
  - 语义配色分类环形图 + 按分类堆叠的每日支出柱状图。
  - 完整 CRUD：按商家/备注/标签/商品搜索、分类与日期筛选、侧边抽屉查看原图与编辑/删除。
- **中/英双语无刷新切换 & PWA 安装**：支持安装到手机桌面，提供类原生 App 底部导航体验。

---

## 技术栈

- **框架**：Next.js 16 (App Router) + React 19 + TypeScript
- **UI 与图表**：Tailwind CSS v4 + shadcn/ui + Lucide Icons + Recharts
- **后端与安全**：Supabase（Auth + PostgreSQL + Private Storage + RLS）
- **AI 视觉识别**：DeepSeek API (`deepseek-flash`) / 阿里云百炼 DashScope (`qwen-vl-ocr`) + Zod 严格校验
- **PWA**：Web App Manifest + Service Worker（拦截 `/share-target` + Cache API 暂存）
- **部署**：Vercel

---

## 快速开始

### 1. 克隆项目并安装依赖

```bash
git clone https://github.com/TonyWen2006/ai-receipt-tracker-pwa.git
cd ai-receipt-tracker-pwa
npm install
```

### 2. 初始化 Supabase 数据库与 Storage

1. 在 [Supabase](https://supabase.com/) 创建项目。
2. 打开 **SQL Editor**，复制并执行 [`supabase/schema.sql`](./supabase/schema.sql)（自动建表、索引、`updated_at` 触发器、私有 `receipts` Bucket 及全部 RLS 策略）。
3. （可选）如需 Google 登录，在 **Authentication → Providers → Google** 中启用，并将回调地址 `http://localhost:3000/auth/callback` 及生产域名回调地址加入 Redirect URLs。

### 3. 配置环境变量

复制 `.env.local.example` 为 `.env.local` 并填入你的密钥：

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_your_key"

# 视觉引擎：deepseek | dashscope
VISION_PROVIDER="deepseek"

DEEPSEEK_API_KEY="sk-your-deepseek-key"
DEEPSEEK_BASE_URL="https://api.deepseek.com"
DEEPSEEK_VISION_MODEL="deepseek-flash"

DASHSCOPE_API_KEY="sk-your-dashscope-key"
DASHSCOPE_BASE_URL="https://dashscope.aliyuncs.com/compatible-mode/v1"
DASHSCOPE_VISION_MODEL="qwen-vl-ocr"
```

### 4. 本地运行

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可体验。

---

## 目录结构

```text
├── app/
│   ├── (auth)/login/              # 邮箱/Google 登录与注册页
│   ├── (app)/
│   │   ├── dashboard/             # 彩色可视化支出看板
│   │   ├── scan/                  # 拍照/选图/分享 → AI 提取 → 单笔/批量校对保存
│   │   └── expenses/              # 账单搜索、筛选、详情抽屉（Signed URL 原图 + 编辑/删除）
│   ├── api/receipts/extract/      # 服务端 AI 视觉提取 API（Zod 校验）
│   └── auth/callback/             # Supabase OAuth 回调路由
├── components/
│   ├── expenses/                  # 单笔表单 ExpenseForm & 批量编辑器 BatchExpenseEditor
│   ├── layout/                    # 桌面顶栏 + 移动底栏 AppShell
│   ├── pwa/                       # Service Worker 注册组件
│   └── ui/                        # shadcn/ui 基础组件
├── lib/
│   ├── supabase/                  # Browser/Server/Middleware 客户端与 CRUD 封装
│   ├── types/                     # Expense 类型与 Zod Schema
│   ├── locales/                   # 中/英双语词典
│   ├── image-compression.ts       # Canvas WebP 前端压缩
│   └── share-cache.ts             # PWA Share Target Cache API 读取工具
├── public/
│   ├── manifest.json              # PWA 清单（含 share_target）
│   └── sw.js                      # Service Worker（拦截分享图片）
├── supabase/
│   └── schema.sql                 # PostgreSQL 建表 + Storage + RLS 脚本
└── proxy.ts                       # Next.js 16 路由鉴权与会话刷新
```

---

## 演进路线（Roadmap）

- [x] **V1 — 极简 MVP 闭环**：Supabase Auth + RLS、前端压缩、单笔/批量 AI 识别、彩色看板、PWA 安装与 Share Target。
- [ ] **V2 — Local-first 与深度体验**：引入 Dexie.js（IndexedDB）离线秒开与增量同步、防重检测、多币种实时汇率换算、单品级价格追踪、AA 分账与月度预算进度条。
- [ ] **V3 — AI 财务副驾驶**：自然语言查账（Function Calling）、一句话/语音记账、AI 消费周报/月报、周期性订阅识别、报销包（CSV + 原图 ZIP）一键导出。

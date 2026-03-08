# 医疗器械投标AI助手

一个专业的医疗器械投标文件分析与报告生成系统，基于智谱AI GLM-4模型构建。

## 功能特性

- 📄 **多格式文件支持** - 支持PDF、Word、Excel、TXT等格式文件上传与解析
- 💬 **智能对话分析** - 基于上传文件内容进行AI对话，回答投标相关问题
- 📊 **自动报告生成** - 一键生成专业的投标分析报告
- 🎨 **现代简洁界面** - 基于React + Tailwind CSS的现代化UI设计

## 技术栈

### 前端
- React 18 + TypeScript
- Vite 构建工具
- Tailwind CSS 样式
- Lucide React 图标

### 后端
- Node.js + Express + TypeScript
- 智谱AI GLM-4 API
- Multer 文件上传

## 项目结构

```
cmb-story/
├── client/                 # 前端项目
│   ├── src/
│   │   ├── components/     # React组件
│   │   ├── lib/            # 工具库
│   │   ├── App.tsx         # 主应用
│   │   └── main.tsx        # 入口文件
│   ├── package.json
│   └── vite.config.ts
├── server/                 # 后端项目
│   ├── src/
│   │   ├── routes/         # API路由
│   │   ├── services/       # 业务逻辑
│   │   ├── types/          # 类型定义
│   │   └── index.ts        # 入口文件
│   ├── package.json
│   └── .env.example
└── README.md
```

## 快速开始

### 1. 安装依赖

```bash
# 安装后端依赖
cd server
npm install

# 安装前端依赖
cd ../client
npm install
```

### 2. 配置环境变量

```bash
cd server
cp .env.example .env
```

编辑 `.env` 文件，配置智谱AI API密钥：

```env
ZHIPU_API_KEY=your_zhipu_api_key_here
```

### 3. 启动开发服务器

```bash
# 启动后端服务 (在 server 目录)
npm run dev

# 启动前端服务 (在 client 目录)
npm run dev
```

访问 http://localhost:5173 即可使用。

## 阿里云部署

详细的阿里云部署指南请参见 [DEPLOYMENT.md](./DEPLOYMENT.md)

## API说明

### 文件上传
- `POST /api/upload` - 上传文件
- `GET /api/upload` - 获取文件列表
- `DELETE /api/upload/:id` - 删除文件

### AI对话
- `POST /api/chat/message` - 发送消息
- `GET /api/chat/history/:sessionId` - 获取历史
- `DELETE /api/chat/history/:sessionId` - 清空历史

### 报告生成
- `POST /api/report/generate` - 生成报告
- `GET /api/report` - 获取报告列表
- `GET /api/report/:id` - 获取报告详情

## 许可证

MIT License

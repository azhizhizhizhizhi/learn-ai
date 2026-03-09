# 投标AI助手

一个专业的医疗器械投标文件分析与标书生成系统，基于智谱AI GLM-4模型构建。

## ✨ 功能特性

### 📋 招标分析
- **双输入方式**：支持上传招标文件（PDF/Word）或直接输入需求描述
- **智能提取**：AI自动识别产品采购清单（品名、规格、单位、数量、最高限价）
- **可编辑清单**：手动编辑、添加、删除产品项
- **重新分析**：根据修改意见重新提取

### 🔗 产品匹配
- 上传公司产品手册、规格书、注册证等
- 匹配招标要求，准备响应材料

### 📚 历史模板
- 上传历史标书文件
- AI学习其格式风格，生成更专业的文档

### 💬 AI对话
- 基于上传文件内容进行智能对话
- 回答投标相关问题，提供专业建议

### 📄 生成标书
一键生成完整的投标响应文件（DOCX格式），包含：
- 封面（项目名称、项目编号、供应商信息）
- 目录
- 磋商申请书
- 报价一览表（含下浮率）
- 磋商报价价格明细表
- 技术性能响应表
- 项目实施方案
- 质量承诺及保障措施

## 🛠 技术栈

### 前端
- **React 18** + TypeScript
- **Vite** 构建工具
- **Tailwind CSS** 样式框架
- **Lucide React** 图标库

### 后端
- **Node.js** + Express + TypeScript
- **智谱AI GLM-4** API
- **Multer** 文件上传
- **docx** 文档生成

## 📦 项目结构

```
cmb-story/
├── client/                    # 前端项目
│   ├── src/
│   │   ├── components/        # React组件
│   │   │   ├── ChatInterface.tsx    # AI对话界面
│   │   │   ├── FileUploader.tsx     # 文件上传组件
│   │   │   ├── ReportPreview.tsx    # 报告预览
│   │   │   └── BidReportGenerator.tsx # 标书生成器
│   │   ├── lib/               # 工具库
│   │   │   ├── api.ts              # API封装
│   │   │   └── utils.ts            # 工具函数
│   │   ├── App.tsx            # 主应用
│   │   └── main.tsx           # 入口文件
│   ├── package.json
│   └── vite.config.ts
├── server/                    # 后端项目
│   ├── src/
│   │   ├── routes/            # API路由
│   │   │   ├── chat.ts             # 对话接口
│   │   │   ├── upload.ts           # 文件上传
│   │   │   └── report.ts           # 报告生成
│   │   ├── services/          # 业务逻辑
│   │   │   ├── aiService.ts        # AI服务
│   │   │   ├── docxGenerator.ts    # DOCX生成
│   │   │   └── fileParser.ts       # 文件解析
│   │   ├── types/             # 类型定义
│   │   └── index.ts           # 入口文件
│   ├── uploads/               # 上传文件存储
│   ├── package.json
│   └── .env.example
├── deploy.sh                  # 一键部署脚本
├── ecosystem.config.js        # PM2配置
├── README.md
└── DEPLOYMENT.md              # 部署指南
```

## 🚀 快速开始

### 前置要求
- Node.js 18+
- npm 或 pnpm
- 智谱AI API密钥

### 1. 克隆项目

```bash
git clone https://github.com/your-username/bid-ai-assistant.git
cd bid-ai-assistant
```

### 2. 安装依赖

```bash
# 安装根目录依赖
npm install

# 安装前端和后端依赖
npm run install:all
```

### 3. 配置环境变量

```bash
cd server
cp .env.example .env
```

编辑 `.env` 文件：

```env
NODE_ENV=development
PORT=3001
ZHIPU_API_KEY=your_zhipu_api_key_here
```

> 获取智谱AI API密钥：https://open.bigmodel.cn/

### 4. 启动开发服务器

```bash
# 在项目根目录运行（同时启动前后端）
npm run dev:full

# 或者分别启动
# 终端1 - 后端
cd server && npm run dev

# 终端2 - 前端
cd client && npm run dev
```

访问 http://localhost:5173 即可使用。

## 📡 API文档

### 文件上传
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/upload | 上传文件 |
| GET | /api/upload | 获取文件列表 |
| GET | /api/upload/:id | 获取文件内容 |
| DELETE | /api/upload/:id | 删除文件 |

### AI对话
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/chat/message | 发送消息 |
| POST | /api/chat/analyze | 分析文件 |
| GET | /api/chat/history/:sessionId | 获取历史 |
| DELETE | /api/chat/history/:sessionId | 清空历史 |

### 报告生成
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/report/generate | 生成报告 |
| POST | /api/report/analysis-docx | 下载分析报告 |
| POST | /api/report/response-docx | 下载投标响应文件 |
| GET | /api/report | 获取报告列表 |
| GET | /api/report/:id | 获取报告详情 |
| DELETE | /api/report/:id | 删除报告 |

## 🌐 部署指南

详细的阿里云部署指南请参见 [DEPLOYMENT.md](./DEPLOYMENT.md)

### 快速部署

```bash
# 1. 上传代码到服务器
scp -r ./* root@your_server_ip:/var/www/bid-ai

# 2. 在服务器上执行部署脚本
ssh root@your_server_ip
cd /var/www/bid-ai
chmod +x deploy.sh
./deploy.sh
```

## 🔧 配置说明

### 支持的文件格式
- PDF文档 (.pdf)
- Word文档 (.docx, .doc)
- 文本文件 (.txt)
- Excel表格 (.xlsx)

### 文件大小限制
- 单个文件最大：50MB
- 超时时间：5分钟（AI分析可能需要较长时间）

## 📝 更新日志

### v2.0.0
- 重构为5大功能模块
- 新增招标分析（双输入、可编辑清单）
- 新增历史模板学习功能
- 优化标书生成（完整DOCX格式）
- 界面全面升级

### v1.0.0
- 初始版本
- 基础文件上传与AI对话
- 简单报告生成

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

## 🙏 致谢

- [智谱AI](https://open.bigmodel.cn/) - 提供GLM-4大模型API
- [docx](https://github.com/dolanmiu/docx) - Word文档生成库
- [Tailwind CSS](https://tailwindcss.com/) - CSS框架

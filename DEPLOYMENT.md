# 阿里云部署指南

本文档详细说明如何将投标AI助手部署到阿里云ECS服务器。

## 一、服务器准备

### 1.1 推荐配置

| 配置项 | 推荐值 |
|--------|--------|
| 实例规格 | 2核4GB及以上 |
| 操作系统 | Ubuntu 22.04 LTS / CentOS 8 / Alibaba Cloud Linux |
| 带宽 | 3Mbps及以上 |
| 系统盘 | 40GB及以上 |

### 1.2 连接服务器

```bash
ssh root@your_server_ip
```

### 1.3 安装基础环境

#### Ubuntu/Debian
```bash
# 更新系统
apt update && apt upgrade -y

# 安装Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
apt install -y nodejs

# 验证安装
node -v
npm -v

# 安装PM2 (进程管理器)
npm install -g pm2

# 安装Nginx
apt install -y nginx
```

#### CentOS/Alibaba Cloud Linux
```bash
# 更新系统
yum update -y

# 安装Node.js 20.x
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
yum install -y nodejs

# 验证安装
node -v
npm -v

# 安装PM2
npm install -g pm2

# 安装Nginx
yum install -y nginx
systemctl enable nginx
systemctl start nginx
```

## 二、上传代码

### 2.1 创建项目目录

```bash
mkdir -p /var/www/your-project
cd /var/www/your-project
```

### 2.2 上传代码

方式一：使用Git (推荐)
```bash
yum install -y git  # CentOS
# apt install -y git  # Ubuntu
git clone your_repository_url .
```

方式二：使用SCP上传
```bash
# 在本地执行
scp -r ./* root@your_server_ip:/var/www/your-project/
```

### 2.3 配置环境变量

```bash
cd /var/www/your-project/server
cp .env.example .env
nano .env
```

编辑 `.env` 文件：
```env
NODE_ENV=production
PORT=3001
ZHIPU_API_KEY=your_zhipu_api_key_here
UPLOAD_DIR=/var/www/your-project/uploads
```

> 获取智谱AI API密钥：https://open.bigmodel.cn/

## 三、安装依赖与构建

### 3.1 后端

```bash
cd /var/www/your-project/server
npm install
```

### 3.2 前端

```bash
cd /var/www/your-project/client
npm install
NODE_ENV=production npm run build
```

构建后的前端文件位于 `client/dist` 目录。

## 四、配置PM2

### 4.1 PM2配置文件

项目已包含 `ecosystem.config.js`，内容如下：

```javascript
module.exports = {
  apps: [{
    name: 'bid-ai-server',
    cwd: '/var/www/your-project/server',
    script: 'npx',
    args: 'tsx src/index.ts',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    }
  }]
};
```

> 注意：请将 `cwd` 路径修改为您的实际项目路径

### 4.2 启动服务

```bash
cd /var/www/your-project
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 五、配置Nginx

### 5.1 创建Nginx配置

```bash
nano /etc/nginx/conf.d/bid-ai.conf
```

#### 子路径方式（推荐）
```nginx
server {
    listen 80;
    server_name your_server_ip;

    # 前端静态文件
    location /your-path {
        alias /var/www/your-project/client/dist;
        index index.html;
        try_files $uri $uri/ /your-path/index.html;
    }

    # API代理
    location /your-path/api {
        rewrite ^/your-path/(.*) /$1 break;
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
        
        # 增加超时时间（AI请求可能较慢）
        proxy_read_timeout 300s;
        proxy_connect_timeout 60s;
        proxy_send_timeout 300s;
    }

    # 上传文件大小限制
    client_max_body_size 50M;
}
```

#### 根路径方式
```nginx
server {
    listen 80;
    server_name your_domain.com;

    location / {
        root /var/www/your-project/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 60s;
        proxy_send_timeout 300s;
    }

    client_max_body_size 50M;
}
```

### 5.2 启用配置

```bash
nginx -t
systemctl restart nginx
```

## 六、配置HTTPS (可选但推荐)

### 6.1 安装Certbot

```bash
# Ubuntu
apt install -y certbot python3-certbot-nginx

# CentOS
yum install -y certbot python3-certbot-nginx
```

### 6.2 申请SSL证书

```bash
certbot --nginx -d your_domain.com
```

按提示完成配置，Certbot会自动修改Nginx配置。

### 6.3 自动续期

```bash
certbot renew --dry-run
```

## 七、配置阿里云安全组

在阿里云控制台，为ECS实例配置安全组规则：

| 端口 | 协议 | 授权对象 | 说明 |
|------|------|----------|------|
| 22 | TCP | 你的IP/32 | SSH（建议限制IP） |
| 80 | TCP | 0.0.0.0/0 | HTTP |
| 443 | TCP | 0.0.0.0/0 | HTTPS |

## 八、创建上传目录

```bash
mkdir -p /var/www/your-project/uploads
chmod -R 755 /var/www/your-project/uploads
```

## 九、验证部署

1. 访问配置的地址
2. 测试文件上传功能
3. 测试AI对话功能
4. 测试报告生成功能

## 十、日常维护

### 10.1 查看日志

```bash
# PM2日志
pm2 logs bid-ai-server

# Nginx日志
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### 10.2 重启服务

```bash
# 重启后端
pm2 restart bid-ai-server

# 重启Nginx
systemctl restart nginx
```

### 10.3 更新代码

```bash
cd /var/www/your-project

# 拉取最新代码
git pull

# 更新后端
cd server
npm install

# 更新前端
cd ../client
npm install
NODE_ENV=production npm run build

# 重启服务
pm2 restart bid-ai-server
```

## 十一、性能优化建议

1. **启用Gzip压缩**: Nginx默认已启用
2. **配置CDN**: 将静态资源托管到阿里云CDN
3. **数据库**: 如需持久化存储，可接入阿里云RDS
4. **文件存储**: 大量文件建议使用阿里云OSS

## 十二、故障排查

### 常见问题

1. **502 Bad Gateway**
   - 检查后端服务是否运行: `pm2 status`
   - 检查端口是否被占用: `netstat -tlnp | grep 3001`

2. **文件上传失败**
   - 检查上传目录权限
   - 检查Nginx配置中的 `client_max_body_size`

3. **AI请求超时**
   - 增加Nginx的 `proxy_read_timeout`
   - 检查智谱AI API是否正常

4. **SSH连接卡住**
   - 检查安全组是否开放22端口
   - 检查服务器防火墙设置

## 十三、快捷脚本

项目提供了便捷脚本：

```bash
# 启动服务
./start.sh

# 停止服务
./stop.sh

# 部署（安装依赖+构建+启动）
./deploy.sh
```

---

如有问题，请参考项目 README.md 或提交 Issue。

# 阿里云部署指南

本文档详细说明如何将医疗器械投标AI助手部署到阿里云ECS服务器。

## 一、服务器准备

### 1.1 购买ECS实例

推荐配置：
- **实例规格**: 2核4GB及以上
- **操作系统**: Ubuntu 22.04 LTS 或 CentOS 8
- **带宽**: 3Mbps及以上
- **系统盘**: 40GB及以上

### 1.2 连接服务器

```bash
ssh root@your_server_ip
```

### 1.3 安装基础环境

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

## 二、上传代码

### 2.1 创建项目目录

```bash
mkdir -p /var/www/cmb-story
cd /var/www/cmb-story
```

### 2.2 上传代码

方式一：使用Git (推荐)
```bash
git clone your_repository_url .
```

方式二：使用SCP上传
```bash
# 在本地执行
scp -r ./cmb-story root@your_server_ip:/var/www/
```

### 2.3 配置环境变量

```bash
cd /var/www/cmb-story/server
cp .env.example .env
nano .env
```

编辑 `.env` 文件：
```env
NODE_ENV=production
PORT=3001
ZHIPU_API_KEY=your_zhipu_api_key_here
UPLOAD_DIR=/var/www/cmb-story/uploads
```

## 三、安装依赖与构建

### 3.1 后端

```bash
cd /var/www/cmb-story/server
npm install
npm run build
```

### 3.2 前端

```bash
cd /var/www/cmb-story/client
npm install
npm run build
```

构建后的前端文件位于 `client/dist` 目录。

## 四、配置PM2

### 4.1 创建PM2配置文件

```bash
cd /var/www/cmb-story
nano ecosystem.config.js
```

内容：
```javascript
module.exports = {
  apps: [{
    name: 'bid-ai-server',
    cwd: '/var/www/cmb-story/server',
    script: 'dist/index.js',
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

### 4.2 启动服务

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 五、配置Nginx

### 5.1 创建Nginx配置

```bash
nano /etc/nginx/sites-available/bid-ai
```

内容：
```nginx
server {
    listen 80;
    server_name your_domain.com;  # 替换为你的域名或IP

    # 前端静态文件
    location / {
        root /var/www/cmb-story/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API代理
    location /api {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
        
        # 增加超时时间（AI请求可能较慢）
        proxy_read_timeout 120s;
        proxy_connect_timeout 60s;
    }

    # 上传文件大小限制
    client_max_body_size 50M;
}
```

### 5.2 启用配置

```bash
ln -s /etc/nginx/sites-available/bid-ai /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

## 六、配置HTTPS (可选但推荐)

### 6.1 安装Certbot

```bash
apt install -y certbot python3-certbot-nginx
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
| 22 | TCP | 你的IP | SSH |
| 80 | TCP | 0.0.0.0/0 | HTTP |
| 443 | TCP | 0.0.0.0/0 | HTTPS |

## 八、创建上传目录

```bash
mkdir -p /var/www/cmb-story/uploads
chown -R www-data:www-data /var/www/cmb-story/uploads
chmod -R 755 /var/www/cmb-story/uploads
```

## 九、验证部署

1. 访问 `http://your_domain.com` 或 `http://your_ip`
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
cd /var/www/cmb-story

# 拉取最新代码
git pull

# 更新后端
cd server
npm install
npm run build
pm2 restart bid-ai-server

# 更新前端
cd ../client
npm install
npm run build
```

## 十一、性能优化建议

1. **启用Gzip压缩**: Nginx默认已启用
2. **配置CDN**: 将静态资源托管到阿里云CDN
3. **数据库**: 如需持久化存储，可接入阿里云RDS
4. **文件存储**: 大量文件建议使用阿里云OSS

## 故障排查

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

## 联系支持

如有问题，请联系技术支持。

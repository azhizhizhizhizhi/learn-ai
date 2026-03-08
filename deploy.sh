#!/bin/bash
# 投标AI助手 - 阿里云一键部署脚本
# 服务器IP: 47.77.184.101

echo "==================================="
echo "  投标AI助手 - 阿里云部署脚本"
echo "==================================="

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 打印带颜色的信息
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then
    print_error "请使用root用户运行此脚本"
    exit 1
fi

# 1. 更新系统
print_info "更新系统..."
apt update && apt upgrade -y

# 2. 安装Node.js 20.x
print_info "安装Node.js 20.x..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    apt install -y nodejs
fi
print_info "Node.js版本: $(node -v)"
print_info "NPM版本: $(npm -v)"

# 3. 安装PM2
print_info "安装PM2..."
npm install -g pm2

# 4. 安装Nginx
print_info "安装Nginx..."
apt install -y nginx

# 5. 创建项目目录
print_info "创建项目目录..."
mkdir -p /var/www/cmb-story
mkdir -p /var/www/cmb-story/uploads

# 6. 配置Nginx
print_info "配置Nginx..."
cat > /etc/nginx/sites-available/bid-ai << 'EOF'
server {
    listen 80;
    server_name 47.77.184.101;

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
        proxy_read_timeout 300s;
        proxy_connect_timeout 60s;
        proxy_send_timeout 300s;
    }

    # 上传文件大小限制
    client_max_body_size 50M;
}
EOF

# 启用配置
ln -sf /etc/nginx/sites-available/bid-ai /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# 测试Nginx配置
nginx -t
if [ $? -eq 0 ]; then
    print_info "Nginx配置正确"
    systemctl restart nginx
else
    print_error "Nginx配置错误"
    exit 1
fi

# 7. 设置目录权限
print_info "设置目录权限..."
chown -R www-data:www-data /var/www/cmb-story/uploads
chmod -R 755 /var/www/cmb-story/uploads

# 8. 安装后端依赖
print_info "安装后端依赖..."
cd /var/www/cmb-story/server
if [ -f "package.json" ]; then
    npm install
else
    print_warn "后端代码未上传，请先上传代码"
fi

# 9. 安装前端依赖并构建
print_info "安装前端依赖并构建..."
cd /var/www/cmb-story/client
if [ -f "package.json" ]; then
    npm install
    npm run build
else
    print_warn "前端代码未上传，请先上传代码"
fi

# 10. 创建PM2配置
print_info "创建PM2配置..."
cat > /var/www/cmb-story/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'bid-ai-server',
    cwd: '/var/www/cmb-story/server',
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
EOF

print_info "==================================="
print_info "  部署脚本执行完成！"
print_info "==================================="
echo ""
print_info "下一步操作："
echo "1. 上传代码到服务器："
echo "   scp -r /Users/136065796qq.com/Desktop/cmb-story/* root@47.77.184.101:/var/www/cmb-story/"
echo ""
echo "2. 配置环境变量："
echo "   nano /var/www/cmb-story/server/.env"
echo "   (填入 ZHIPU_API_KEY=你的密钥)"
echo ""
echo "3. 启动服务："
echo "   cd /var/www/cmb-story && pm2 start ecosystem.config.js"
echo ""
echo "4. 访问网站："
echo "   http://47.77.184.101"

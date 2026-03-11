#!/bin/bash
# 投标AI助手 - 阿里云一键部署脚本
# 使用方法: ./deploy.sh

echo "==================================="
echo "  投标AI助手 - 阿里云部署脚本"
echo "==================================="

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
print_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 配置变量（请根据实际情况修改）
PROJECT_DIR="/var/www/your-project"
PROJECT_NAME="bid-ai"

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then
    print_error "请使用root用户运行此脚本"
    exit 1
fi

# 1. 更新系统
print_info "更新系统..."
if command -v apt &> /dev/null; then
    apt update && apt upgrade -y
else
    yum update -y
fi

# 2. 安装Node.js 20.x
print_info "安装Node.js 20.x..."
if ! command -v node &> /dev/null; then
    if command -v apt &> /dev/null; then
        curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
        apt install -y nodejs
    else
        curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
        yum install -y nodejs
    fi
fi
print_info "Node.js版本: $(node -v)"
print_info "NPM版本: $(npm -v)"

# 3. 安装PM2
print_info "安装PM2..."
npm install -g pm2

# 4. 安装Nginx
print_info "安装Nginx..."
if command -v apt &> /dev/null; then
    apt install -y nginx
else
    yum install -y nginx
fi

# 5. 创建项目目录
print_info "创建项目目录..."
mkdir -p $PROJECT_DIR
mkdir -p $PROJECT_DIR/uploads

# 6. 配置Nginx（子路径方式）
print_info "配置Nginx..."
cat > /etc/nginx/conf.d/$PROJECT_NAME.conf << EOF
# 投标AI助手 - 子路径配置

server {
    listen 80;
    server_name your_server_ip;

    # 前端静态文件 - 子路径
    location /$PROJECT_NAME {
        alias $PROJECT_DIR/client/dist;
        index index.html;
        try_files \$uri \$uri/ /$PROJECT_NAME/index.html;
    }

    # API代理 - 子路径
    location /$PROJECT_NAME/api {
        rewrite ^/$PROJECT_NAME/(.*) /\$1 break;
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_cache_bypass \$http_upgrade;
        
        # 增加超时时间（AI请求可能较慢）
        proxy_read_timeout 300s;
        proxy_connect_timeout 60s;
        proxy_send_timeout 300s;
    }

    # 上传文件大小限制
    client_max_body_size 50M;
}
EOF

# 测试Nginx配置
nginx -t
if [ $? -eq 0 ]; then
    print_info "Nginx配置正确"
    systemctl enable nginx
    systemctl restart nginx
else
    print_error "Nginx配置错误"
    exit 1
fi

# 7. 设置目录权限
print_info "设置目录权限..."
chown -R nginx:nginx $PROJECT_DIR/uploads 2>/dev/null || chown -R www-data:www-data $PROJECT_DIR/uploads 2>/dev/null || true
chmod -R 755 $PROJECT_DIR/uploads

# 8. 安装后端依赖
print_info "安装后端依赖..."
cd $PROJECT_DIR/server
if [ -f "package.json" ]; then
    npm install
    print_info "后端依赖安装完成"
else
    print_warn "后端代码未上传，跳过依赖安装"
fi

# 9. 安装前端依赖并构建
print_info "安装前端依赖并构建..."
cd $PROJECT_DIR/client
if [ -f "package.json" ]; then
    npm install
    NODE_ENV=production npm run build
    print_info "前端构建完成"
else
    print_warn "前端代码未上传，跳过构建"
fi

# 10. 创建PM2配置
print_info "创建PM2配置..."
cat > $PROJECT_DIR/ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: '$PROJECT_NAME-server',
    cwd: '$PROJECT_DIR/server',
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
echo "1. 如未上传代码，请上传："
echo "   scp -r /path/to/cmb-story/* root@your_server_ip:$PROJECT_DIR/"
echo ""
echo "2. 配置环境变量："
echo "   nano $PROJECT_DIR/server/.env"
echo "   (填入 ZHIPU_API_KEY=你的密钥)"
echo ""
echo "3. 启动服务："
echo "   cd $PROJECT_DIR && pm2 start ecosystem.config.js"
echo "   pm2 save && pm2 startup"
echo ""
echo "4. 访问网站："
echo "   http://your_server_ip/$PROJECT_NAME/"

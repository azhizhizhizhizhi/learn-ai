#!/bin/bash
# 投标AI助手 - 一键启动脚本
# 使用方法: ./start.sh

echo "========================================"
echo "  投标AI助手 - 一键启动"
echo "========================================"

# 配置变量（请根据实际情况修改）
PROJECT_DIR="/var/www/your-project"
SERVER_DIR="$PROJECT_DIR/server"
CLIENT_DIR="$PROJECT_DIR/client"
PROJECT_NAME="bid-ai"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_info() { echo -e "${GREEN}[INFO]${NC} $1"; }
print_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# 切换到项目目录
cd $PROJECT_DIR || { print_error "项目目录不存在: $PROJECT_DIR"; exit 1; }

# 1. 停止并清理旧的PM2进程
print_info "停止旧的PM2进程..."
pm2 delete all 2>/dev/null
pm2 save --force 2>/dev/null

# 2. 创建.env配置文件（如不存在）
if [ ! -f "$SERVER_DIR/.env" ]; then
    print_info "创建环境配置文件..."
    cat > $SERVER_DIR/.env << ENVEOF
NODE_ENV=production
PORT=3001
ZHIPU_API_KEY=YOUR_ZHIPU_API_KEY_HERE
ZHIPU_MODEL=glm-4.7
UPLOAD_DIR=$SERVER_DIR/uploads
ENVEOF
    print_warn ".env 文件已创建，请记得填入您的智谱AI API Key"
else
    print_info ".env 文件已存在"
fi

# 3. 创建uploads目录
mkdir -p $SERVER_DIR/uploads
chmod 755 $SERVER_DIR/uploads

# 4. 安装后端依赖
print_info "安装后端依赖..."
cd $SERVER_DIR
npm install --registry=https://registry.npmmirror.com
if [ $? -ne 0 ]; then
    print_error "后端依赖安装失败"
    exit 1
fi
print_info "后端依赖安装完成"

# 5. 安装前端依赖并构建
print_info "安装前端依赖..."
cd $CLIENT_DIR
npm install --registry=https://registry.npmmirror.com
if [ $? -ne 0 ]; then
    print_error "前端依赖安装失败"
    exit 1
fi

print_info "构建前端..."
NODE_ENV=production npm run build
if [ $? -ne 0 ]; then
    print_error "前端构建失败"
    exit 1
fi
print_info "前端构建完成"

# 6. 创建PM2配置文件
print_info "创建PM2配置..."
cat > $PROJECT_DIR/ecosystem.config.js << PM2EOF
module.exports = {
  apps: [{
    name: '$PROJECT_NAME-server',
    cwd: '$SERVER_DIR',
    script: 'npx',
    args: 'tsx src/index.ts',
    interpreter: 'none',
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
PM2EOF

# 7. 启动PM2服务
print_info "启动PM2服务..."
cd $PROJECT_DIR
pm2 start ecosystem.config.js
sleep 3

# 8. 检查服务状态
pm2 list

# 9. 配置Nginx
print_info "配置Nginx..."
cat > /etc/nginx/conf.d/$PROJECT_NAME.conf << NGINXEOF
server {
    listen 80;
    server_name your_server_ip;

    # 前端静态文件
    location /$PROJECT_NAME {
        alias $CLIENT_DIR/dist;
        index index.html;
        try_files \$uri \$uri/ /$PROJECT_NAME/index.html;
    }

    # API代理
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
        proxy_read_timeout 300s;
        proxy_connect_timeout 60s;
        proxy_send_timeout 300s;
    }

    client_max_body_size 50M;
}
NGINXEOF

# 测试并重启Nginx
nginx -t && systemctl restart nginx
if [ $? -eq 0 ]; then
    print_info "Nginx配置成功"
else
    print_error "Nginx配置失败"
fi

# 10. 保存PM2配置
pm2 save

echo ""
echo "========================================"
echo -e "${GREEN}  启动完成！${NC}"
echo "========================================"
echo ""
echo "访问地址: http://your_server_ip/$PROJECT_NAME/"
echo ""
echo "常用命令:"
echo "  查看状态: pm2 list"
echo "  查看日志: pm2 logs $PROJECT_NAME-server"
echo "  重启服务: pm2 restart $PROJECT_NAME-server"
echo "  停止服务: sh stop.sh"
echo ""

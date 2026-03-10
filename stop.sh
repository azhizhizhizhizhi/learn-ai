#!/bin/bash
# 投标AI助手 - 一键停止脚本

echo "========================================"
echo "  投标AI助手 - 一键停止"
echo "========================================"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_info() { echo -e "${GREEN}[INFO]${NC} $1"; }

# 1. 停止PM2服务
print_info "停止PM2服务..."
pm2 stop zhao-ai-server 2>/dev/null
pm2 delete zhao-ai-server 2>/dev/null
pm2 save --force 2>/dev/null

# 2. 询问是否停止Nginx
read -p "是否停止Nginx服务？(y/n): " stop_nginx
if [ "$stop_nginx" = "y" ] || [ "$stop_nginx" = "Y" ]; then
    print_info "停止Nginx..."
    systemctl stop nginx
fi

echo ""
echo "========================================"
echo -e "${GREEN}  服务已停止${NC}"
echo "========================================"
echo ""
echo "重新启动请执行: sh start.sh"
echo ""

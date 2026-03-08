import 'dotenv/config';
import app from './app';
import * as fs from 'fs';

const PORT = process.env.PORT || 3001;

// 确保上传目录存在
const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

app.listen(PORT, () => {
  console.log(`🚀 服务器已启动`);
  console.log(`📡 API地址: http://localhost:${PORT}`);
  console.log(`🌍 环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📁 上传目录: ${uploadDir}`);
});

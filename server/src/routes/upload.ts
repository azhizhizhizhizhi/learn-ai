import { Router, Request, Response } from 'express';
import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { FileParser } from '../services/fileParser';

const router = Router();

// 确保上传目录存在
const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 配置multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// 文件过滤器
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/markdown'
  ];
  
  const allowedExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.md'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`不支持的文件类型: ${file.mimetype || ext}`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800') // 默认50MB
  }
});

// 存储已解析的文件内容
const parsedFilesStore = new Map<string, { name: string; content: string; type: string; size: number }>();

/**
 * 上传文件接口
 */
router.post('/', upload.array('files', 10), async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请选择要上传的文件'
      });
    }

    const parsedFiles = await FileParser.parseMultiple(
      files.map(f => ({ path: f.path, originalname: f.originalname }))
    );

    // 存储解析结果并生成ID
    const results = parsedFiles.map((pf, index) => {
      const id = uuidv4();
      // 存储时包含文件大小
      parsedFilesStore.set(id, { ...pf, size: files[index].size });
      return {
        id,
        name: pf.name,
        type: pf.type,
        size: files[index].size,
        contentPreview: pf.content.substring(0, 500) + (pf.content.length > 500 ? '...' : '')
      };
    });

    res.json({
      success: true,
      data: {
        files: results,
        message: `成功上传并解析 ${files.length} 个文件`
      }
    });
  } catch (error) {
    console.error('文件上传错误:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : '文件上传失败'
    });
  }
});

/**
 * 获取文件内容
 */
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const file = parsedFilesStore.get(id);
  
  if (!file) {
    return res.status(404).json({
      success: false,
      error: '文件不存在或已过期'
    });
  }

  res.json({
    success: true,
    data: file
  });
});

/**
 * 获取所有已上传的文件列表
 */
router.get('/', (req: Request, res: Response) => {
  const files = Array.from(parsedFilesStore.entries()).map(([id, file]) => ({
    id,
    name: file.name,
    type: file.type,
    size: file.size || 0
  }));

  res.json({
    success: true,
    data: files
  });
});

/**
 * 删除文件
 */
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (parsedFilesStore.has(id)) {
    parsedFilesStore.delete(id);
    res.json({
      success: true,
      message: '文件已删除'
    });
  } else {
    res.status(404).json({
      success: false,
      error: '文件不存在'
    });
  }
});

/**
 * 清空所有文件
 */
router.delete('/', (req: Request, res: Response) => {
  parsedFilesStore.clear();
  res.json({
    success: true,
    message: '所有文件已清空'
  });
});

export { parsedFilesStore };
export default router;

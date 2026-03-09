import { Router, Request, Response } from 'express';
import { AiService } from '../services/aiService';
import { generateBidResponseDocument, generateAnalysisReport } from '../services/docxGenerator';
import { parsedFilesStore } from './upload';
import multer from 'multer';
import { FileParser } from '../services/fileParser';

const router = Router();
const aiService = new AiService();

// 配置临时文件上传
const upload = multer({ dest: './uploads/temp/' });

// 存储生成的报告
const reportStore = new Map<string, { id: string; title: string; content: string; createdAt: Date }>();

/**
 * 生成分析报告（Markdown）
 */
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const { fileIds, title } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({ success: false, error: '请选择要生成报告的文件' });
    }

    const fileContents: Array<{ name: string; content: string; type: string }> = [];
    for (const id of fileIds) {
      const file = parsedFilesStore.get(id);
      if (file) fileContents.push(file);
    }

    if (fileContents.length === 0) {
      return res.status(400).json({ success: false, error: '未找到有效文件' });
    }

    const analysisResult = await aiService.analyzeBidDocuments(fileContents);
    const reportContent = await aiService.generateReport(fileContents, analysisResult);

    const { v4: uuidv4 } = require('uuid');
    const reportId = uuidv4();
    const report = {
      id: reportId,
      title: title || `投标分析报告 - ${new Date().toLocaleDateString('zh-CN')}`,
      content: reportContent,
      createdAt: new Date()
    };

    reportStore.set(reportId, report);
    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '报告生成失败' });
  }
});

/**
 * 生成投标分析报告（DOCX下载）
 */
router.post('/analysis-docx', async (req: Request, res: Response) => {
  try {
    const { fileIds } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({ success: false, error: '请选择要分析的招标文件' });
    }

    const fileContents: Array<{ name: string; content: string; type: string }> = [];
    for (const id of fileIds) {
      const file = parsedFilesStore.get(id);
      if (file) fileContents.push(file);
    }

    if (fileContents.length === 0) {
      return res.status(400).json({ success: false, error: '未找到有效文件' });
    }

    const analysisResult = await aiService.analyzeBidDocuments(fileContents);

    const docxBuffer = await generateAnalysisReport({
      projectName: '招标项目',
      projectNo: '',
      analysisContent: analysisResult
    });

    const fileName = `投标分析报告_${new Date().toISOString().split('T')[0]}.docx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.send(docxBuffer);
  } catch (error) {
    console.error('Analysis report generation error:', error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '报告生成失败' });
  }
});

/**
 * 生成投标响应文件（DOCX下载）
 */
router.post('/response-docx', async (req: Request, res: Response) => {
  try {
    const { fileIds, supplierInfo, discount } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({ success: false, error: '请上传招标文件' });
    }

    const fileContents: Array<{ name: string; content: string; type: string }> = [];
    for (const id of fileIds) {
      const file = parsedFilesStore.get(id);
      if (file) fileContents.push(file);
    }

    if (fileContents.length === 0) {
      return res.status(400).json({ success: false, error: '未找到有效文件' });
    }

    // 使用AI提取项目信息和产品清单
    const extractedData = await aiService.extractBidResponseData(fileContents, [], supplierInfo, discount || 5);

    // 转换产品列表格式
    const products = (extractedData.items || []).map((item: any, index: number) => ({
      seq: item.序号 || index + 1,
      name: item.品名 || '',
      spec: item.规格 || '',
      unit: item.单位 || '',
      quantity: parseFloat(item.数量) || 1,
      maxPrice: parseFloat(item.单价 || item.合计 || 0)
    }));

    const docxBuffer = await generateBidResponseDocument({
      projectName: extractedData.projectName || '招标项目',
      projectNo: extractedData.projectNo || '',
      purchaser: '采购人',
      agent: '代理机构',
      products: products,
      supplierInfo: {
        name: supplierInfo?.name || '',
        address: supplierInfo?.address || '',
        phone: supplierInfo?.phone || '',
        bankName: supplierInfo?.bankName || '',
        bankAccount: supplierInfo?.bankAccount || ''
      },
      discount: parseFloat(discount) || 5
    });

    const fileName = `投标响应文件_${new Date().toISOString().split('T')[0]}.docx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
    res.send(docxBuffer);
  } catch (error) {
    console.error('Response document generation error:', error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '投标响应文件生成失败' });
  }
});

/**
 * 获取报告列表
 */
router.get('/', (req: Request, res: Response) => {
  const reports = Array.from(reportStore.values()).map(r => ({
    id: r.id, title: r.title, createdAt: r.createdAt
  }));
  res.json({ success: true, data: reports });
});

/**
 * 获取报告详情
 */
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const report = reportStore.get(id);
  if (!report) {
    return res.status(404).json({ success: false, error: '报告不存在' });
  }
  res.json({ success: true, data: report });
});

/**
 * 生成投标报告（基于招标需求+产品信息）
 */
router.post('/generate-bid', upload.array('files'), async (req: Request, res: Response) => {
  try {
    const { bidRequirements, productInfo } = req.body;
    const files = req.files as Express.Multer.File[];

    if (!bidRequirements && !productInfo) {
      return res.status(400).json({ success: false, error: '请提供招标需求或产品信息' });
    }

    let fileContents: Array<{ name: string; content: string; type: string }> = [];
    if (files && files.length > 0) {
      fileContents = await FileParser.parseMultiple(files.map(f => ({ path: f.path, originalname: f.originalname })));
    }

    const reportContent = await aiService.generateBidReport({ bidRequirements, productInfo, fileContents });

    const { v4: uuidv4 } = require('uuid');
    const reportId = uuidv4();
    const report = {
      id: reportId,
      title: `投标报告 - ${new Date().toLocaleDateString('zh-CN')}`,
      content: reportContent,
      createdAt: new Date()
    };

    reportStore.set(reportId, report);
    res.json({ success: true, data: report });
  } catch (error) {
    console.error('Bid report generation error:', error);
    res.status(500).json({ success: false, error: error instanceof Error ? error.message : '报告生成失败' });
  }
});

/**
 * 删除报告
 */
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  if (reportStore.has(id)) {
    reportStore.delete(id);
    res.json({ success: true, message: '报告已删除' });
  } else {
    res.status(404).json({ success: false, error: '报告不存在' });
  }
});

export default router;

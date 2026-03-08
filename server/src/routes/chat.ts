import { Router, Request, Response } from 'express';
import { AiService } from '../services/aiService';
import { parsedFilesStore } from './upload';

const router = Router();
const aiService = new AiService();

// 存储对话历史
const chatHistoryStore = new Map<string, Array<{ role: 'user' | 'assistant'; content: string }>>();

/**
 * 发送消息并获取AI回复
 */
router.post('/message', async (req: Request, res: Response) => {
  try {
    const { message, sessionId, fileIds } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: '请输入消息内容'
      });
    }

    // 获取或创建会话历史
    if (!chatHistoryStore.has(sessionId)) {
      chatHistoryStore.set(sessionId, []);
    }
    const history = chatHistoryStore.get(sessionId)!;

    // 获取相关文件内容
    const fileContents: Array<{ name: string; content: string; type: string }> = [];
    if (fileIds && Array.isArray(fileIds)) {
      for (const id of fileIds) {
        const file = parsedFilesStore.get(id);
        if (file) {
          fileContents.push(file);
        }
      }
    }

    // 构建消息
    let fullMessage = message;
    if (fileContents.length > 0) {
      const fileContext = fileContents.map(f => 
        `[文件: ${f.name}]\n${f.content.substring(0, 3000)}`
      ).join('\n\n');
      fullMessage = `参考以下文件内容：\n\n${fileContext}\n\n用户问题：${message}`;
    }

    // 添加用户消息到历史
    history.push({ role: 'user', content: fullMessage });

    // 构建系统提示
    const systemPrompt = `你是一位专业的医疗器械投标顾问，拥有丰富的招投标经验。
你的职责是帮助用户分析投标文件、解答投标相关问题、提供专业的建议。

你的回答应该：
1. 专业、准确、有针对性
2. 使用Markdown格式，结构清晰
3. 必要时引用具体的数据和条款
4. 给出实用、可操作的建议

如果用户上传了文件，请基于文件内容进行分析和回答。`;

    // 调用AI服务
    const messages = [
      { role: 'system' as const, content: systemPrompt },
      ...history.slice(-10) // 保留最近10条消息作为上下文
    ];

    const response = await aiService.chat(messages);

    // 添加AI回复到历史
    history.push({ role: 'assistant', content: response });

    res.json({
      success: true,
      data: {
        response,
        sessionId
      }
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : '对话请求失败'
    });
  }
});

/**
 * 分析上传的文件
 */
router.post('/analyze', async (req: Request, res: Response) => {
  try {
    const { fileIds } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请选择要分析的文件'
      });
    }

    // 获取文件内容
    const fileContents: Array<{ name: string; content: string; type: string }> = [];
    for (const id of fileIds) {
      const file = parsedFilesStore.get(id);
      if (file) {
        fileContents.push(file);
      }
    }

    if (fileContents.length === 0) {
      return res.status(400).json({
        success: false,
        error: '未找到有效文件'
      });
    }

    // 调用AI分析
    const analysisResult = await aiService.analyzeBidDocuments(fileContents);

    res.json({
      success: true,
      data: {
        analysis: analysisResult,
        filesAnalyzed: fileContents.length
      }
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : '文件分析失败'
    });
  }
});

/**
 * 获取对话历史
 */
router.get('/history/:sessionId', (req: Request, res: Response) => {
  const { sessionId } = req.params;
  const history = chatHistoryStore.get(sessionId) || [];

  res.json({
    success: true,
    data: history
  });
});

/**
 * 清空对话历史
 */
router.delete('/history/:sessionId', (req: Request, res: Response) => {
  const { sessionId } = req.params;
  chatHistoryStore.delete(sessionId);

  res.json({
    success: true,
    message: '对话历史已清空'
  });
});

export default router;

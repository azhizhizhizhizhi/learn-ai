import axios from 'axios';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ZhipuResponse {
  id: string;
  created: number;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class AiService {
  private apiKey: string;
  private model: string;
  private baseUrl: string = 'https://open.bigmodel.cn/api/paas/v4';

  constructor() {
    this.apiKey = process.env.ZHIPU_API_KEY || '';
    this.model = process.env.ZHIPU_MODEL || 'glm-5';
  }

  /**
   * 发送聊天请求到智谱AI
   */
  async chat(messages: ChatMessage[]): Promise<string> {
    if (!this.apiKey) {
      throw new Error('智谱AI API Key 未配置，请在 .env 文件中设置 ZHIPU_API_KEY');
    }

    try {
      const response = await axios.post<ZhipuResponse>(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.model,
          messages: messages.map(m => ({
            role: m.role,
            content: m.content
          })),
          temperature: 0.7,
          top_p: 0.9,
          max_tokens: 4096
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 240000 // 4分钟超时
        }
      );

      return response.data.choices[0]?.message?.content || '';
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMsg = error.response?.data?.error?.message || error.message;
        throw new Error(`AI请求失败: ${errorMsg}`);
      }
      throw error;
    }
  }

  /**
   * 分析投标文件
   */
  async analyzeBidDocuments(fileContents: Array<{ name: string; content: string; type: string }>): Promise<string> {
    const systemPrompt = `你是一位专业的医疗器械投标顾问，拥有丰富的招投标经验。
请根据用户上传的文件内容，提供专业的分析和建议。

分析时请关注以下几个方面：
1. 招标文件的核心要求和截止日期
2. 所需资质和证书
3. 技术参数要求
4. 评分标准
5. 潜在风险和注意事项
6. 建议的响应策略

请用清晰、专业的语言进行回答，使用Markdown格式输出。`;

    const userContent = fileContents.map(f => 
      `## 文件: ${f.name} (${f.type})\n\n${f.content.substring(0, 8000)}`
    ).join('\n\n---\n\n');

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `请分析以下投标文件：\n\n${userContent}` }
    ];

    return this.chat(messages);
  }

  /**
   * 生成投标分析报告
   */
  async generateReport(fileContents: Array<{ name: string; content: string; type: string }>, analysisResult: string): Promise<string> {
    const systemPrompt = `你是一位专业的医疗器械投标报告撰写专家。
请根据提供的文件内容和初步分析，生成一份结构完整、内容详实的投标分析报告。

报告应包含以下章节：
1. 项目概述
2. 招标要求分析
3. 资质要求核查
4. 技术参数对比
5. 竞争优势分析
6. 风险评估
7. 建议与策略
8. 结论

请使用Markdown格式，确保报告专业、严谨、实用。`;

    const userContent = fileContents.map(f => 
      `### ${f.name}\n${f.content.substring(0, 5000)}`
    ).join('\n\n');

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `文件内容：\n${userContent}\n\n初步分析：\n${analysisResult}\n\n请生成完整的投标分析报告。` }
    ];

    return this.chat(messages);
  }

  /**
   * 生成投标报告（基于招标需求+产品信息）
   */
  async generateBidReport(data: {
    bidRequirements: string;
    productInfo: string;
    fileContents?: Array<{ name: string; content: string; type: string }>;
  }): Promise<string> {
    const systemPrompt = `你是一位专业的医疗器械投标报告撰写专家。
请根据用户提供的招标需求和产品信息，生成一份专业的投标报告。

报告应包含以下章节：
1. 项目概述 - 简要描述招标项目背景
2. 招标需求分析 - 详细分析招标方的各项要求
3. 产品方案 - 介绍推荐的产品及如何满足需求
4. 技术参数对比 - 将产品参数与招标要求逐项对比
5. 资质与认证 - 列出相关资质证书
6. 报价方案 - 提供报价建议（如有）
7. 服务承诺 - 售后服务及培训计划
8. 竞争优势 - 突出自身优势
9. 风险评估 - 潜在风险及应对措施
10. 结论与建议 - 总结并给出行动建议

请使用Markdown格式，确保报告专业、严谨、实用。`;

    let userContent = '';

    if (data.bidRequirements) {
      userContent += `## 招标需求\n\n${data.bidRequirements}\n\n`;
    }

    if (data.productInfo) {
      userContent += `## 产品信息\n\n${data.productInfo}\n\n`;
    }

    if (data.fileContents && data.fileContents.length > 0) {
      userContent += `## 附件内容\n\n`;
      data.fileContents.forEach(f => {
        userContent += `### ${f.name}\n${f.content.substring(0, 5000)}\n\n`;
      });
    }

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `请根据以下信息生成投标报告：\n\n${userContent}` }
    ];

    return this.chat(messages);
  }

  /**
   * 流式聊天（用于实时响应）
   */
  async *chatStream(messages: ChatMessage[]): AsyncGenerator<string> {
    if (!this.apiKey) {
      throw new Error('智谱AI API Key 未配置');
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.model,
          messages: messages.map(m => ({
            role: m.role,
            content: m.content
          })),
          temperature: 0.7,
          stream: true
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          responseType: 'stream'
        }
      );

      // 简化处理，返回完整响应
      const fullResponse = await this.chat(messages);
      yield fullResponse;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMsg = error.response?.data?.error?.message || error.message;
        throw new Error(`AI请求失败: ${errorMsg}`);
      }
      throw error;
    }
  }
}

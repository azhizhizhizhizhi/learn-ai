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
    this.model = process.env.ZHIPU_MODEL || 'glm-4.7';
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
   * 解析分析结果为结构化数据
   */
  async parseAnalysisToStructured(analysisResult: string, fileContents: Array<{ name: string; content: string; type: string }>): Promise<{
    projectOverview: string;
    requirements: string[];
    qualifications: string[];
    technicalRequirements: string[];
    suggestions: string[];
    risks: string[];
    conclusion: string;
  }> {
    const systemPrompt = `你是一个数据解析专家。请从以下分析文本中提取结构化信息，以JSON格式返回。
返回格式必须是纯JSON，不要包含markdown代码块标记：
{
  "projectOverview": "项目概述内容",
  "requirements": ["要求1", "要求2"],
  "qualifications": ["资质1", "资质2"],
  "technicalRequirements": ["技术要求1", "技术要求2"],
  "suggestions": ["建议1", "建议2"],
  "risks": ["风险1", "风险2"],
  "conclusion": "结论内容"
}`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `请解析以下分析结果：\n\n${analysisResult}` }
    ];

    const response = await this.chat(messages);
    
    try {
      // 尝试提取JSON
      let jsonStr = response;
      if (response.includes('```json')) {
        jsonStr = response.match(/```json\s*([\s\S]*?)\s*```/)?.[1] || response;
      } else if (response.includes('```')) {
        jsonStr = response.match(/```\s*([\s\S]*?)\s*```/)?.[1] || response;
      }
      return JSON.parse(jsonStr.trim());
    } catch (e) {
      // 解析失败，返回默认结构
      return {
        projectOverview: '请参考原始分析结果',
        requirements: ['详见原始分析'],
        qualifications: ['详见原始分析'],
        technicalRequirements: ['详见原始分析'],
        suggestions: ['详见原始分析'],
        risks: ['详见原始分析'],
        conclusion: analysisResult.substring(0, 500)
      };
    }
  }

  /**
   * 提取投标响应数据
   */
  async extractBidResponseData(
    bidFileContents: Array<{ name: string; content: string; type: string }>,
    productFileContents: Array<{ name: string; content: string; type: string }>,
    supplierInfo: any,
    discount: string
  ): Promise<{
    projectName: string;
    projectNo: string;
    items: Array<{ 序号: string; 品名: string; 规格: string; 单位: string; 数量: string; 单价?: string; 合计?: string }>;
    totalPrice: string;
    implementationPlan: string;
    qualityCommitment: string;
    afterSalesService: string;
  }> {
    const systemPrompt = `你是一个投标文件解析专家。请从招标文件中提取项目信息和采购清单，并生成投标响应数据。
返回格式必须是纯JSON，不要包含markdown代码块标记：
{
  "projectName": "项目名称",
  "projectNo": "项目编号",
  "items": [{"序号": "1", "品名": "产品名", "规格": "规格", "单位": "个", "数量": "10", "单价": "100", "合计": "1000"}],
  "totalPrice": "总价",
  "implementationPlan": "项目实施方案内容",
  "qualityCommitment": "质量承诺内容",
  "afterSalesService": "售后服务内容"
}`;

    const bidContent = bidFileContents.map(f => f.content.substring(0, 15000)).join('\n\n');
    const productContent = productFileContents.map(f => f.content.substring(0, 5000)).join('\n\n');

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `招标文件内容：\n${bidContent}\n\n产品信息：\n${productContent || '未提供'}\n\n下浮率：${discount || '0'}%\n\n请提取并生成投标响应数据。` }
    ];

    const response = await this.chat(messages);
    
    try {
      let jsonStr = response;
      if (response.includes('```json')) {
        jsonStr = response.match(/```json\s*([\s\S]*?)\s*```/)?.[1] || response;
      } else if (response.includes('```')) {
        jsonStr = response.match(/```\s*([\s\S]*?)\s*```/)?.[1] || response;
      }
      return JSON.parse(jsonStr.trim());
    } catch (e) {
      return {
        projectName: '项目名称（请手动填写）',
        projectNo: '项目编号（请手动填写）',
        items: [],
        totalPrice: '0',
        implementationPlan: '详细的实施方案将在后续补充...',
        qualityCommitment: '我方承诺提供的产品符合国家质量标准...',
        afterSalesService: '我方提供完善的售后服务...'
      };
    }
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

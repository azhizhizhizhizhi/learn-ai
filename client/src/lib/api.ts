import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 300000, // AI请求可能需要较长时间（5分钟）
  headers: {
    'Content-Type': 'application/json',
  },
});

// 响应拦截器
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.error || error.message || '请求失败';
    return Promise.reject(new Error(message));
  }
);

// 文件上传API
export const uploadApi = {
  // 上传文件
  uploadFiles: async (files: FileList | File[]) => {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('files', file);
    });
    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // 获取文件列表
  getFiles: async () => {
    const response = await api.get('/upload');
    return response.data;
  },

  // 获取文件内容
  getFile: async (id: string) => {
    const response = await api.get(`/upload/${id}`);
    return response.data;
  },

  // 删除文件
  deleteFile: async (id: string) => {
    const response = await api.delete(`/upload/${id}`);
    return response.data;
  },

  // 清空所有文件
  clearFiles: async () => {
    const response = await api.delete('/upload');
    return response.data;
  },
};

// 聊天API
export const chatApi = {
  // 发送消息
  sendMessage: async (message: string, sessionId: string, fileIds?: string[]) => {
    const response = await api.post('/chat/message', {
      message,
      sessionId,
      fileIds,
    });
    return response.data;
  },

  // 分析文件
  analyzeFiles: async (fileIds: string[]) => {
    const response = await api.post('/chat/analyze', {
      fileIds,
    });
    return response.data;
  },

  // 获取对话历史
  getHistory: async (sessionId: string) => {
    const response = await api.get(`/chat/history/${sessionId}`);
    return response.data;
  },

  // 清空对话历史
  clearHistory: async (sessionId: string) => {
    const response = await api.delete(`/chat/history/${sessionId}`);
    return response.data;
  },
};

// 报告API
export const reportApi = {
  // 生成报告
  generateReport: async (fileIds: string[], title?: string) => {
    const response = await api.post('/report/generate', {
      fileIds,
      title,
    });
    return response.data;
  },

  // 生成投标分析报告（DOCX下载）
  downloadAnalysisReport: async (fileIds: string[], projectInfo?: { name: string }) => {
    const response = await api.post('/report/analysis-docx', {
      fileIds,
      projectInfo,
    }, {
      responseType: 'blob',
    });
    
    // 创建下载链接
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const fileName = `投标分析报告_${new Date().toISOString().split('T')[0]}.docx`;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    
    return { success: true };
  },

  // 生成投标响应文件（DOCX下载）
  downloadResponseDocument: async (data: {
    fileIds: string[];
    productFileIds?: string[];
    supplierInfo?: {
      name: string;
      address: string;
      phone: string;
      bankName: string;
      bankAccount: string;
    };
    discount?: string;
  }) => {
    const response = await api.post('/report/response-docx', data, {
      responseType: 'blob',
    });
    
    // 创建下载链接
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    const contentDisposition = response.headers['content-disposition'];
    let fileName = `投标响应文件_${new Date().toISOString().split('T')[0]}.docx`;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename\*?=['"]?(?:UTF-\d['"]*)?([^;\r\n"']+)/);
      if (match && match[1]) {
        fileName = decodeURIComponent(match[1]);
      }
    }
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    
    return { success: true };
  },

  // 生成投标报告（基于招标需求+产品信息）
  generateBidReport: async (data: {
    bidRequirements: string;
    productInfo: string;
    files?: File[];
  }) => {
    if (data.files && data.files.length > 0) {
      const formData = new FormData();
      formData.append('bidRequirements', data.bidRequirements);
      formData.append('productInfo', data.productInfo);
      data.files.forEach(file => {
        formData.append('files', file);
      });
      const response = await api.post('/report/generate-bid', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } else {
      const response = await api.post('/report/generate-bid', {
        bidRequirements: data.bidRequirements,
        productInfo: data.productInfo,
      });
      return response.data;
    }
  },

  // 获取报告列表
  getReports: async () => {
    const response = await api.get('/report');
    return response.data;
  },

  // 获取报告详情
  getReport: async (id: string) => {
    const response = await api.get(`/report/${id}`);
    return response.data;
  },

  // 删除报告
  deleteReport: async (id: string) => {
    const response = await api.delete(`/report/${id}`);
    return response.data;
  },
};

// 健康检查
export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;

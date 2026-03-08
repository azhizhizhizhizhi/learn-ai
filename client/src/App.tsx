import { useState, useCallback, useEffect } from 'react';
import { FileText, MessageSquare, BarChart3, Activity, Menu, X, FilePlus } from 'lucide-react';
import { FileUploader } from './components/FileUploader';
import { ChatInterface } from './components/ChatInterface';
import { ReportPreview } from './components/ReportPreview';
import { BidReportGenerator, BidReportData } from './components/BidReportGenerator';
import { uploadApi, chatApi, reportApi } from './lib/api';
import { generateSessionId } from './lib/utils';
import { cn } from './lib/utils';

interface FileInfo {
  id: string;
  name: string;
  type: string;
  size: number;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ReportData {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
}

type ActiveTab = 'upload' | 'chat' | 'report' | 'bid-report';

function App() {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [report, setReport] = useState<ReportData | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('upload');
  const [uploading, setUploading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [bidReportLoading, setBidReportLoading] = useState(false);
  const [sessionId] = useState(generateSessionId);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // 页面加载时获取已上传的文件列表
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const result = await uploadApi.getFiles();
        if (result.success && result.data) {
          setFiles(result.data);
        }
      } catch (error) {
        console.error('Failed to fetch files:', error);
      }
    };
    fetchFiles();
  }, []);

  const handleUpload = useCallback(async (fileList: FileList) => {
    setUploading(true);
    try {
      const result = await uploadApi.uploadFiles(fileList);
      if (result.success && result.data?.files) {
        setFiles((prev: FileInfo[]) => [...prev, ...result.data.files]);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert(error instanceof Error ? error.message : '上传失败');
    } finally {
      setUploading(false);
    }
  }, []);

  const handleRemoveFile = useCallback(async (id: string) => {
    try {
      await uploadApi.deleteFile(id);
      setFiles((prev: FileInfo[]) => prev.filter((f: FileInfo) => f.id !== id));
    } catch (error) {
      console.error('Delete error:', error);
    }
  }, []);

  const handleSendMessage = useCallback(async (message: string) => {
    const fileIds = files.map((f: FileInfo) => f.id);
    setMessages((prev: Message[]) => [...prev, { role: 'user', content: message }]);
    setChatLoading(true);
    
    try {
      const result = await chatApi.sendMessage(message, sessionId, fileIds);
      if (result.success && result.data?.response) {
        setMessages((prev: Message[]) => [...prev, { role: 'assistant', content: result.data.response }]);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '发送失败';
      setMessages((prev: Message[]) => [...prev, { role: 'assistant', content: `错误: ${errorMsg}` }]);
    } finally {
      setChatLoading(false);
    }
  }, [files, sessionId]);

  const handleClearChat = useCallback(async () => {
    await chatApi.clearHistory(sessionId);
    setMessages([]);
  }, [sessionId]);

  const handleGenerateReport = useCallback(async () => {
    if (files.length === 0) {
      alert('请先上传文件');
      return;
    }

    setReportLoading(true);
    try {
      const result = await reportApi.generateReport(files.map((f: FileInfo) => f.id));
      if (result.success && result.data) {
        setReport({
          id: result.data.id,
          title: result.data.title,
          content: result.data.content,
          createdAt: new Date(result.data.createdAt),
        });
        setActiveTab('report');
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : '生成报告失败');
    } finally {
      setReportLoading(false);
    }
  }, [files]);

  const handleGenerateBidReport = useCallback(async (data: BidReportData) => {
    setBidReportLoading(true);
    try {
      const result = await reportApi.generateBidReport({
        bidRequirements: data.bidRequirements,
        productInfo: data.productInfo,
      });
      if (result.success && result.data) {
        setReport({
          id: result.data.id,
          title: result.data.title,
          content: result.data.content,
          createdAt: new Date(result.data.createdAt),
        });
        setActiveTab('report');
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : '生成报告失败');
    } finally {
      setBidReportLoading(false);
    }
  }, []);

  const navItems = [
    { id: 'upload' as const, label: '文件上传', icon: FileText },
    { id: 'chat' as const, label: 'AI 对话', icon: MessageSquare },
    { id: 'bid-report' as const, label: '投标报告', icon: FilePlus },
    { id: 'report' as const, label: '分析报告', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* 侧边栏 */}
      <aside className={cn(
        'bg-white border-r border-gray-200 flex flex-col transition-all duration-300',
        sidebarOpen ? 'w-64' : 'w-16'
      )}>
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary-500" />
              <span className="font-semibold text-gray-800">投标AI助手</span>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all',
                activeTab === item.id
                  ? 'bg-primary-50 text-primary-600 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <item.icon className="w-5 h-5" />
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        {sidebarOpen && (
          <div className="p-4 border-t border-gray-100">
            <div className="text-xs text-gray-500">
              <p>医疗器械投标分析</p>
              <p className="mt-1">版本 1.0.0</p>
            </div>
          </div>
        )}
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部栏 */}
        <header className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-800">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            {files.length > 0 && activeTab === 'upload' && (
              <button
                onClick={handleGenerateReport}
                disabled={reportLoading}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  reportLoading
                    ? 'bg-gray-100 text-gray-400'
                    : 'bg-primary-500 text-white hover:bg-primary-600'
                )}
              >
                {reportLoading ? '生成中...' : '生成分析报告'}
              </button>
            )}
          </div>
        </header>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'upload' && (
            <div className="max-w-3xl mx-auto">
              <div className="mb-6">
                <h2 className="text-lg font-medium text-gray-700 mb-2">上传投标文件</h2>
                <p className="text-sm text-gray-500">
                  上传招标文件、产品参数、公司资质等文件，AI将自动分析内容
                </p>
              </div>
              <FileUploader
                files={files}
                onUpload={handleUpload}
                onRemove={handleRemoveFile}
                uploading={uploading}
              />
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="h-full max-w-4xl mx-auto">
              <ChatInterface
                messages={messages}
                onSend={handleSendMessage}
                onClear={handleClearChat}
                loading={chatLoading}
                className="h-full"
              />
            </div>
          )}

          {activeTab === 'bid-report' && (
            <div className="h-full">
              <BidReportGenerator
                onGenerate={handleGenerateBidReport}
                loading={bidReportLoading}
              />
            </div>
          )}

          {activeTab === 'report' && (
            <div className="max-w-4xl mx-auto">
              {report ? (
                <ReportPreview
                  title={report.title}
                  content={report.content}
                  createdAt={report.createdAt}
                />
              ) : (
                <div className="text-center py-20">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <BarChart3 className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500">暂无报告</p>
                  <p className="text-sm text-gray-400 mt-1">请先生成报告</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

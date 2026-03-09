import { useState, useCallback } from 'react';
import { FileText, MessageSquare, FilePlus, Package, History, Menu, X, Activity, Send, Edit2, Check, RefreshCw } from 'lucide-react';
import { FileUploader } from './components/FileUploader';
import { ChatInterface } from './components/ChatInterface';
import { BidReportGenerator } from './components/BidReportGenerator';
import { uploadApi, chatApi } from './lib/api';
import { generateSessionId } from './lib/utils';
import { cn } from './lib/utils';

interface FileInfo { id: string; name: string; type: string; size: number; }
interface Message { role: 'user' | 'assistant'; content: string; }
interface ProductRequirement { seq: number; name: string; spec: string; unit: string; quantity: number; maxPrice: number; }

type ActiveTab = 'bidding-analysis' | 'product-match' | 'history-template' | 'chat' | 'generate';
type FileCategory = 'bidding' | 'history' | 'product';

function App() {
  const [biddingFiles, setBiddingFiles] = useState<FileInfo[]>([]);
  const [historyFiles, setHistoryFiles] = useState<FileInfo[]>([]);
  const [productFiles, setProductFiles] = useState<FileInfo[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('bidding-analysis');
  const [uploading, setUploading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [productRequirements, setProductRequirements] = useState<ProductRequirement[]>([]);
  const [sessionId] = useState(generateSessionId);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  // 新增状态：问题输入和编辑功能
  const [questionInput, setQuestionInput] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<ProductRequirement | null>(null);

  const handleUpload = useCallback(async (fileList: FileList, category: FileCategory) => {
    setUploading(true);
    try {
      const result = await uploadApi.uploadFiles(fileList);
      if (result.success && result.data?.files) {
        const newFiles: FileInfo[] = result.data.files.map((f: any) => ({ id: f.id, name: f.originalname, type: f.mimetype, size: f.size }));
        if (category === 'bidding') setBiddingFiles(prev => [...prev, ...newFiles]);
        else if (category === 'history') setHistoryFiles(prev => [...prev, ...newFiles]);
        else if (category === 'product') setProductFiles(prev => [...prev, ...newFiles]);
      }
    } catch (error) { alert(error instanceof Error ? error.message : '上传失败'); }
    finally { setUploading(false); }
  }, []);

  const handleRemoveFile = useCallback(async (id: string, category: FileCategory) => {
    try {
      await uploadApi.deleteFile(id);
      if (category === 'bidding') setBiddingFiles(prev => prev.filter(f => f.id !== id));
      else if (category === 'history') setHistoryFiles(prev => prev.filter(f => f.id !== id));
      else if (category === 'product') setProductFiles(prev => prev.filter(f => f.id !== id));
    } catch (error) { console.error('Delete error:', error); }
  }, []);

  // 改进：支持文件+文字组合分析
  const handleAnalyzeBidding = useCallback(async (customPrompt?: string) => {
    if (biddingFiles.length === 0 && !questionInput.trim() && !customPrompt) { 
      alert('请先上传招标文件或输入需求描述'); 
      return; 
    }
    setAnalyzing(true);
    try {
      const basePrompt = '请分析招标文件/需求中的产品采购清单，提取所有需要采购的产品名称、规格、单位、数量和最高限价。以JSON数组格式输出，格式：[{"seq":1,"name":"品名","spec":"规格","unit":"单位","quantity":数量,"maxPrice":价格}]';
      const prompt = customPrompt || (questionInput.trim() ? `${basePrompt}\n\n用户补充需求：${questionInput}` : basePrompt);
      
      const result = await chatApi.sendMessage(prompt, sessionId, biddingFiles.map(f => f.id));
      if (result.success && result.data?.response) {
        const jsonMatch = result.data.response.match(/\[[\s\S]*\]/);
        if (jsonMatch) { 
          const products = JSON.parse(jsonMatch[0]); 
          setProductRequirements(products); 
        }
      }
    } catch (error) { alert(error instanceof Error ? error.message : '分析失败'); }
    finally { setAnalyzing(false); }
  }, [biddingFiles, sessionId, questionInput]);

  // 新增：重新分析（带修改意见）
  const handleReanalyze = useCallback(async () => {
    if (!questionInput.trim()) {
      alert('请在输入框中填写修改意见后重新分析');
      return;
    }
    await handleAnalyzeBidding(`请根据以下修改意见重新分析并输出完整的产品清单：${questionInput}`);
    setQuestionInput('');
  }, [questionInput, handleAnalyzeBidding]);

  // 新增：编辑产品项
  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditForm({ ...productRequirements[index] });
  };

  const handleSaveEdit = () => {
    if (editForm && editingIndex !== null) {
      const updated = [...productRequirements];
      updated[editingIndex] = editForm;
      setProductRequirements(updated);
      setEditingIndex(null);
      setEditForm(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditForm(null);
  };

  // 新增：删除产品项
  const handleDeleteItem = (index: number) => {
    const updated = productRequirements.filter((_, i) => i !== index);
    setProductRequirements(updated);
  };

  // 新增：手动添加产品项
  const handleAddItem = () => {
    const newItem: ProductRequirement = {
      seq: productRequirements.length + 1,
      name: '',
      spec: '',
      unit: '套',
      quantity: 1,
      maxPrice: 0
    };
    setProductRequirements([...productRequirements, newItem]);
    setEditingIndex(productRequirements.length);
    setEditForm(newItem);
  };

  const handleSendMessage = useCallback(async (message: string) => {
    const allFiles = [...biddingFiles, ...historyFiles, ...productFiles];
    setMessages(prev => [...prev, { role: 'user', content: message }]);
    setChatLoading(true);
    try {
      const result = await chatApi.sendMessage(message, sessionId, allFiles.map(f => f.id));
      if (result.success && result.data?.response) setMessages(prev => [...prev, { role: 'assistant', content: result.data.response }]);
    } catch (error) { setMessages(prev => [...prev, { role: 'assistant', content: `错误: ${error instanceof Error ? error.message : '发送失败'}` }]); }
    finally { setChatLoading(false); }
  }, [biddingFiles, historyFiles, productFiles, sessionId]);

  const handleClearChat = useCallback(async () => { await chatApi.clearHistory(sessionId); setMessages([]); }, [sessionId]);
  const handleNotify = useCallback((message: string, type: 'success' | 'error') => { if (type === 'error') alert(message); }, []);

  const navItems = [
    { id: 'bidding-analysis' as const, label: '招标分析', icon: FileText },
    { id: 'product-match' as const, label: '产品匹配', icon: Package },
    { id: 'history-template' as const, label: '历史模板', icon: History },
    { id: 'chat' as const, label: 'AI 对话', icon: MessageSquare },
    { id: 'generate' as const, label: '生成标书', icon: FilePlus },
  ];

  const allUploadedFileIds = [...biddingFiles, ...historyFiles, ...productFiles].map(f => f.id);

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className={cn('bg-white border-r border-gray-200 flex flex-col transition-all duration-300', sidebarOpen ? 'w-64' : 'w-16')}>
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          {sidebarOpen && <div className="flex items-center gap-2"><Activity className="w-6 h-6 text-primary-500" /><span className="font-semibold text-gray-800">投标AI助手</span></div>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">{sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}</button>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all', activeTab === item.id ? 'bg-primary-50 text-primary-600 font-medium' : 'text-gray-600 hover:bg-gray-100')}>
              <item.icon className="w-5 h-5" />{sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>
        {sidebarOpen && <div className="p-4 border-t border-gray-100 text-xs text-gray-500"><p>医疗器械投标分析</p><p className="mt-1">版本 2.0.0</p></div>}
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-4"><h1 className="text-xl font-semibold text-gray-800">{navItems.find(n => n.id === activeTab)?.label}</h1></header>

        <div className="flex-1 overflow-auto p-6">
          {activeTab === 'bidding-analysis' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* 文件上传区域 */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-medium text-gray-700 mb-2">上传招标文件（可选）</h2>
                <p className="text-sm text-gray-500 mb-4">支持PDF、Word等格式，AI将自动分析文件内容</p>
                <FileUploader files={biddingFiles} onUpload={files => handleUpload(files, 'bidding')} onRemove={id => handleRemoveFile(id, 'bidding')} uploading={uploading} />
              </div>

              {/* 问题输入区域 */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-medium text-gray-700 mb-2">描述需求 / 提出问题</h2>
                <p className="text-sm text-gray-500 mb-4">可以补充招标需求、对分析结果提出修改意见</p>
                <textarea
                  value={questionInput}
                  onChange={e => setQuestionInput(e.target.value)}
                  placeholder="例如：&#10;- 需要采购XX型号的医疗设备...&#10;- 分析结果中第3项的数量需要修改为10...&#10;- 请添加XX产品的规格要求..."
                  className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
                <div className="mt-4 flex gap-3">
                  <button 
                    onClick={() => handleAnalyzeBidding()} 
                    disabled={analyzing || (biddingFiles.length === 0 && !questionInput.trim())} 
                    className={cn('flex-1 py-3 rounded-lg font-medium flex items-center justify-center gap-2', 
                      (analyzing || (biddingFiles.length === 0 && !questionInput.trim())) 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                        : 'bg-primary-500 text-white hover:bg-primary-600'
                    )}
                  >
                    <Send className="w-4 h-4" />
                    {analyzing ? '分析中...' : '开始分析'}
                  </button>
                  {productRequirements.length > 0 && (
                    <button 
                      onClick={handleReanalyze} 
                      disabled={analyzing || !questionInput.trim()} 
                      className={cn('px-6 py-3 rounded-lg font-medium flex items-center justify-center gap-2', 
                        (analyzing || !questionInput.trim()) 
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                          : 'bg-orange-500 text-white hover:bg-orange-600'
                      )}
                    >
                      <RefreshCw className="w-4 h-4" />
                      重新分析
                    </button>
                  )}
                </div>
              </div>

              {/* 分析结果区域 */}
              {productRequirements.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-700">识别到的产品清单 ({productRequirements.length}项)</h3>
                    <button onClick={handleAddItem} className="px-3 py-1.5 text-sm bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100">+ 添加项目</button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-left w-12">序号</th>
                          <th className="px-3 py-2 text-left">品名</th>
                          <th className="px-3 py-2 text-left">规格</th>
                          <th className="px-3 py-2 text-left w-16">单位</th>
                          <th className="px-3 py-2 text-right w-20">数量</th>
                          <th className="px-3 py-2 text-right w-28">最高限价</th>
                          <th className="px-3 py-2 text-center w-24">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {productRequirements.map((p, i) => (
                          <tr key={i} className="hover:bg-gray-50">
                            {editingIndex === i ? (
                              <>
                                <td className="px-3 py-2">
                                  <input type="number" value={editForm?.seq || i + 1} onChange={e => setEditForm(prev => prev ? { ...prev, seq: parseInt(e.target.value) || 0 } : null)} className="w-12 px-2 py-1 border rounded" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="text" value={editForm?.name || ''} onChange={e => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)} className="w-full px-2 py-1 border rounded" placeholder="品名" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="text" value={editForm?.spec || ''} onChange={e => setEditForm(prev => prev ? { ...prev, spec: e.target.value } : null)} className="w-full px-2 py-1 border rounded" placeholder="规格" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="text" value={editForm?.unit || ''} onChange={e => setEditForm(prev => prev ? { ...prev, unit: e.target.value } : null)} className="w-16 px-2 py-1 border rounded" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="number" value={editForm?.quantity || 0} onChange={e => setEditForm(prev => prev ? { ...prev, quantity: parseFloat(e.target.value) || 0 } : null)} className="w-16 px-2 py-1 border rounded text-right" />
                                </td>
                                <td className="px-3 py-2">
                                  <input type="number" value={editForm?.maxPrice || 0} onChange={e => setEditForm(prev => prev ? { ...prev, maxPrice: parseFloat(e.target.value) || 0 } : null)} className="w-24 px-2 py-1 border rounded text-right" />
                                </td>
                                <td className="px-3 py-2 text-center">
                                  <button onClick={handleSaveEdit} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check className="w-4 h-4" /></button>
                                  <button onClick={handleCancelEdit} className="p-1 text-gray-400 hover:bg-gray-100 rounded ml-1"><X className="w-4 h-4" /></button>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-3 py-2">{p.seq || i + 1}</td>
                                <td className="px-3 py-2 font-medium">{p.name}</td>
                                <td className="px-3 py-2 text-gray-600">{p.spec}</td>
                                <td className="px-3 py-2">{p.unit}</td>
                                <td className="px-3 py-2 text-right">{p.quantity}</td>
                                <td className="px-3 py-2 text-right text-primary-600">¥{(p.maxPrice || 0).toFixed(2)}</td>
                                <td className="px-3 py-2 text-center">
                                  <button onClick={() => handleStartEdit(i)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4" /></button>
                                  <button onClick={() => handleDeleteItem(i)} className="p-1 text-red-400 hover:bg-red-50 rounded ml-1"><X className="w-4 h-4" /></button>
                                </td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* 总价统计 */}
                  <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                    <span className="text-sm text-gray-500">共计 {productRequirements.length} 项</span>
                    <div className="text-right">
                      <span className="text-sm text-gray-500 mr-2">合计：</span>
                      <span className="text-lg font-semibold text-primary-600">
                        ¥{productRequirements.reduce((sum, p) => sum + (p.maxPrice || 0) * (p.quantity || 0), 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'product-match' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
                <h2 className="text-lg font-medium text-gray-700 mb-2">上传产品文件</h2>
                <p className="text-sm text-gray-500 mb-4">上传公司产品手册、规格书、注册证等，用于匹配招标要求</p>
                <FileUploader files={productFiles} onUpload={files => handleUpload(files, 'product')} onRemove={id => handleRemoveFile(id, 'product')} uploading={uploading} />
              </div>
              {productRequirements.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-medium text-gray-700 mb-4">产品匹配状态</h3>
                  <div className="space-y-2">
                    {productRequirements.slice(0, 10).map((p, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div><span className="font-medium">{p.name}</span><span className="text-gray-500 ml-2">{p.spec}</span></div>
                        <span className={cn('px-2 py-1 text-xs rounded-full', productFiles.length > 0 ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600')}>{productFiles.length > 0 ? '已上传产品资料' : '待上传'}</span>
                      </div>
                    ))}
                    {productRequirements.length > 10 && <p className="text-center text-gray-500 text-sm">...还有 {productRequirements.length - 10} 项</p>}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'history-template' && (
            <div className="max-w-4xl mx-auto">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-medium text-gray-700 mb-2">上传历史标书（可选）</h2>
                <p className="text-sm text-gray-500 mb-4">上传公司以前做过的标书，AI将学习其格式和风格</p>
                <FileUploader files={historyFiles} onUpload={files => handleUpload(files, 'history')} onRemove={id => handleRemoveFile(id, 'history')} uploading={uploading} />
                {historyFiles.length > 0 && <div className="mt-4 p-4 bg-green-50 rounded-lg"><p className="text-green-700 text-sm">已上传 {historyFiles.length} 个历史标书，生成时将参考其格式</p></div>}
              </div>
            </div>
          )}

          {activeTab === 'chat' && <div className="h-full"><ChatInterface messages={messages} onSend={handleSendMessage} onClear={handleClearChat} loading={chatLoading} /></div>}
          {activeTab === 'generate' && <BidReportGenerator uploadedFileIds={allUploadedFileIds} onNotify={handleNotify} />}
        </div>
      </main>
    </div>
  );
}
export default App;

import { useState } from 'react';
import { ClipboardList, Loader2, Download, FileCheck, Settings } from 'lucide-react';
import { cn } from '../lib/utils';
import { reportApi } from '../lib/api';

interface BidReportGeneratorProps {
  uploadedFileIds: string[];
  onNotify?: (message: string, type: 'success' | 'error') => void;
}

interface SupplierInfo {
  name: string;
  address: string;
  phone: string;
  bankName: string;
  bankAccount: string;
}

export function BidReportGenerator({ uploadedFileIds, onNotify }: BidReportGeneratorProps) {
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingResponse, setLoadingResponse] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [supplierInfo, setSupplierInfo] = useState<SupplierInfo>({
    name: '', address: '', phone: '', bankName: '', bankAccount: ''
  });
  const [discount, setDiscount] = useState('5');

  const handleGenerateAnalysisReport = async () => {
    if (uploadedFileIds.length === 0) { onNotify?.('请先上传招标文件', 'error'); return; }
    setLoadingAnalysis(true);
    try {
      await reportApi.downloadAnalysisReport(uploadedFileIds);
      onNotify?.('投标分析报告已下载', 'success');
    } catch (error) {
      onNotify?.(error instanceof Error ? error.message : '生成失败', 'error');
    } finally { setLoadingAnalysis(false); }
  };

  const handleGenerateResponseDocument = async () => {
    if (uploadedFileIds.length === 0) { onNotify?.('请先上传招标文件', 'error'); return; }
    setLoadingResponse(true);
    try {
      await reportApi.downloadResponseDocument({ fileIds: uploadedFileIds, supplierInfo, discount });
      onNotify?.('投标响应文件已下载', 'success');
    } catch (error) {
      onNotify?.(error instanceof Error ? error.message : '生成失败', 'error');
    } finally { setLoadingResponse(false); }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-800">生成投标文件</h2>
            <p className="text-sm text-gray-500">基于上传的文件，生成完整的投标响应文件</p>
          </div>
          <button onClick={() => setShowSettings(!showSettings)} className={cn('p-2 rounded-lg transition-all', showSettings ? 'bg-primary-100 text-primary-600' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100')}>
            <Settings className="w-5 h-5" />
          </button>
        </div>

        {showSettings && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <h3 className="text-sm font-medium text-gray-700 mb-3">供应商信息设置</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input type="text" placeholder="公司名称" value={supplierInfo.name} onChange={e => setSupplierInfo(prev => ({ ...prev, name: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
              <input type="text" placeholder="公司地址" value={supplierInfo.address} onChange={e => setSupplierInfo(prev => ({ ...prev, address: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
              <input type="text" placeholder="联系电话" value={supplierInfo.phone} onChange={e => setSupplierInfo(prev => ({ ...prev, phone: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
              <input type="text" placeholder="开户银行" value={supplierInfo.bankName} onChange={e => setSupplierInfo(prev => ({ ...prev, bankName: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
              <input type="text" placeholder="银行账号" value={supplierInfo.bankAccount} onChange={e => setSupplierInfo(prev => ({ ...prev, bankAccount: e.target.value }))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 md:col-span-2" />
              <div className="md:col-span-2 flex items-center gap-2">
                <label className="text-sm text-gray-600">下浮率(%):</label>
                <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" min="0" max="100" step="0.1" />
              </div>
            </div>
          </div>
        )}

        {uploadedFileIds.length === 0 ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6"><p className="text-yellow-700 text-sm">请先上传招标文件、产品文件和历史标书</p></div>
        ) : (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6"><p className="text-green-700 text-sm">已上传 {uploadedFileIds.length} 个文件，可以生成投标文件</p></div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-gray-200 rounded-xl p-6 hover:border-blue-300 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center"><ClipboardList className="w-6 h-6 text-blue-600" /></div>
              <div><h3 className="font-semibold text-gray-800">投标分析报告</h3><p className="text-xs text-gray-500">分析招标要求</p></div>
            </div>
            <p className="text-sm text-gray-600 mb-4">自动分析招标文件的核心要求、资质门槛、技术参数和评分标准。</p>
            <button onClick={handleGenerateAnalysisReport} disabled={loadingAnalysis || uploadedFileIds.length === 0} className={cn('w-full py-3 rounded-lg font-medium flex items-center justify-center gap-2', loadingAnalysis || uploadedFileIds.length === 0 ? 'bg-gray-100 text-gray-400' : 'bg-blue-500 text-white hover:bg-blue-600')}>
              {loadingAnalysis ? <><Loader2 className="w-5 h-5 animate-spin" />分析中...</> : <><Download className="w-5 h-5" />生成分析报告</>}
            </button>
          </div>

          <div className="border border-gray-200 rounded-xl p-6 hover:border-green-300 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center"><FileCheck className="w-6 h-6 text-green-600" /></div>
              <div><h3 className="font-semibold text-gray-800">投标响应文件</h3><p className="text-xs text-gray-500">生成完整标书</p></div>
            </div>
            <p className="text-sm text-gray-600 mb-4">参考历史标书格式，生成完整的投标响应文件（含报价表、技术响应表等）。</p>
            <button onClick={handleGenerateResponseDocument} disabled={loadingResponse || uploadedFileIds.length === 0} className={cn('w-full py-3 rounded-lg font-medium flex items-center justify-center gap-2', loadingResponse || uploadedFileIds.length === 0 ? 'bg-gray-100 text-gray-400' : 'bg-green-500 text-white hover:bg-green-600')}>
              {loadingResponse ? <><Loader2 className="w-5 h-5 animate-spin" />生成中...</> : <><Download className="w-5 h-5" />生成响应文件</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { FileText, Upload, ClipboardList, Settings, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

interface Step {
  id: number;
  title: string;
  icon: React.ReactNode;
  completed: boolean;
}

interface BidReportGeneratorProps {
  onGenerate: (data: BidReportData) => Promise<void>;
  loading: boolean;
}

export interface BidReportData {
  bidRequirements: string;
  templateFileId?: string;
  productInfo: string;
  productFileIds?: string[];
}

export function BidReportGenerator({ onGenerate, loading }: BidReportGeneratorProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [bidRequirements, setBidRequirements] = useState('');
  const [productInfo, setProductInfo] = useState('');
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [productFiles, setProductFiles] = useState<File[]>([]);

  const steps: Step[] = [
    { id: 1, title: '招标需求', icon: <ClipboardList className="w-5 h-5" />, completed: currentStep > 1 },
    { id: 2, title: '报告模板', icon: <FileText className="w-5 h-5" />, completed: currentStep > 2 },
    { id: 3, title: '产品信息', icon: <Settings className="w-5 h-5" />, completed: currentStep > 3 },
    { id: 4, title: '生成报告', icon: <Upload className="w-5 h-5" />, completed: false },
  ];

  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleTemplateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setTemplateFile(file);
    }
  };

  const handleProductFilesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setProductFiles(prev => [...prev, ...files]);
  };

  const removeProductFile = (index: number) => {
    setProductFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerateReport = async () => {
    const data: BidReportData = {
      bidRequirements,
      productInfo,
    };
    await onGenerate(data);
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return bidRequirements.trim().length > 0;
      case 2:
        return true; // 模板是可选的
      case 3:
        return productInfo.trim().length > 0 || productFiles.length > 0;
      default:
        return true;
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* 步骤指示器 */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
                    currentStep === step.id
                      ? 'bg-primary-500 text-white'
                      : step.completed
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-500'
                  )}
                >
                  {step.icon}
                </div>
                <span className={cn(
                  'mt-2 text-sm font-medium',
                  currentStep === step.id ? 'text-primary-600' : 'text-gray-500'
                )}>
                  {step.title}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div className={cn(
                  'flex-1 h-1 mx-2 mt-[-20px]',
                  step.completed ? 'bg-green-500' : 'bg-gray-200'
                )} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 步骤内容 */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        {/* 第一步：招标需求 */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">填写招标需求</h2>
            <p className="text-sm text-gray-500">
              请描述招标项目的具体要求，包括技术参数、资质要求、评分标准等
            </p>
            <textarea
              value={bidRequirements}
              onChange={(e) => setBidRequirements(e.target.value)}
              placeholder="例如：&#10;1. 项目名称：XX医院医疗设备采购&#10;2. 预算金额：XXX万元&#10;3. 核心技术要求：...&#10;4. 资质要求：...&#10;5. 评分标准：..."
              className="w-full h-64 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
            />
            <p className="text-xs text-gray-400">
              已输入 {bidRequirements.length} 个字符
            </p>
          </div>
        )}

        {/* 第二步：报告模板 */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">上传报告模板（可选）</h2>
            <p className="text-sm text-gray-500">
              如果有指定的报告格式要求，请上传模板文件，AI将按模板结构生成报告
            </p>
            
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <input
                type="file"
                id="template-upload"
                className="hidden"
                accept=".doc,.docx,.pdf"
                onChange={handleTemplateUpload}
              />
              <label
                htmlFor="template-upload"
                className="cursor-pointer"
              >
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">点击上传模板文件</p>
                <p className="text-sm text-gray-400 mt-1">支持 Word、PDF 格式</p>
              </label>
            </div>

            {templateFile && (
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                <FileText className="w-5 h-5 text-green-600" />
                <span className="text-sm text-green-700">{templateFile.name}</span>
                <button
                  onClick={() => setTemplateFile(null)}
                  className="ml-auto text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            )}

            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-700">
                💡 提示：不上传模板时，系统将使用标准投标报告格式生成
              </p>
            </div>
          </div>
        )}

        {/* 第三步：产品信息 */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">提供产品信息</h2>
            <p className="text-sm text-gray-500">
              请输入或上传您要投标的产品详细信息
            </p>
            
            <textarea
              value={productInfo}
              onChange={(e) => setProductInfo(e.target.value)}
              placeholder="请输入产品信息，包括：&#10;- 产品名称、型号&#10;- 技术参数&#10;- 功能特点&#10;- 认证资质&#10;- 价格信息等"
              className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
            />

            <div className="border-t pt-4">
              <p className="text-sm font-medium text-gray-700 mb-2">或上传产品文档</p>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <input
                  type="file"
                  id="product-upload"
                  className="hidden"
                  multiple
                  accept=".doc,.docx,.pdf,.xls,.xlsx"
                  onChange={handleProductFilesUpload}
                />
                <label htmlFor="product-upload" className="cursor-pointer">
                  <span className="text-primary-600 hover:text-primary-700">+ 添加产品文档</span>
                </label>
              </div>

              {productFiles.length > 0 && (
                <div className="mt-3 space-y-2">
                  {productFiles.map((file, index) => (
                    <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                      <FileText className="w-4 h-4 text-gray-500" />
                      <span className="text-sm text-gray-700">{file.name}</span>
                      <button
                        onClick={() => removeProductFile(index)}
                        className="ml-auto text-gray-400 hover:text-red-500"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 第四步：确认生成 */}
        {currentStep === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">确认并生成报告</h2>
            <p className="text-sm text-gray-500">
              请确认以下信息，然后生成投标报告
            </p>

            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-2">招标需求</h3>
                <p className="text-sm text-gray-600 line-clamp-3">
                  {bidRequirements || '未填写'}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-2">报告模板</h3>
                <p className="text-sm text-gray-600">
                  {templateFile ? templateFile.name : '使用标准格式'}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-2">产品信息</h3>
                <p className="text-sm text-gray-600 line-clamp-3">
                  {productInfo || '未填写'}
                </p>
                {productFiles.length > 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    已上传 {productFiles.length} 个产品文档
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={handleGenerateReport}
              disabled={loading}
              className={cn(
                'w-full py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2',
                loading
                  ? 'bg-gray-100 text-gray-400'
                  : 'bg-primary-500 text-white hover:bg-primary-600'
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  正在生成报告...
                </>
              ) : (
                <>
                  生成投标报告
                  <ChevronRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        )}

        {/* 导航按钮 */}
        <div className="flex justify-between mt-6 pt-4 border-t">
          <button
            onClick={handleBack}
            disabled={currentStep === 1}
            className={cn(
              'px-4 py-2 rounded-lg transition-colors',
              currentStep === 1
                ? 'text-gray-300 cursor-not-allowed'
                : 'text-gray-600 hover:bg-gray-100'
            )}
          >
            ← 上一步
          </button>
          
          {currentStep < 4 && (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className={cn(
                'px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2',
                canProceed()
                  ? 'bg-primary-500 text-white hover:bg-primary-600'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              )}
            >
              下一步
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

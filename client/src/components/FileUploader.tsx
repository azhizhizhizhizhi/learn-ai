import React, { useCallback } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { cn, formatFileSize, getFileIcon } from '../lib/utils';

interface FileInfo {
  id: string;
  name: string;
  type: string;
  size: number;
  contentPreview?: string;
}

interface FileUploaderProps {
  files: FileInfo[];
  onUpload: (files: FileList) => Promise<void>;
  onRemove: (id: string) => void;
  uploading?: boolean;
  className?: string;
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  files,
  onUpload,
  onRemove,
  uploading = false,
  className,
}) => {
  const handleDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        await onUpload(e.dataTransfer.files);
      }
    },
    [onUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleFileInput = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        await onUpload(e.target.files);
        e.target.value = '';
      }
    },
    [onUpload]
  );

  return (
    <div className={cn('space-y-4', className)}>
      {/* 上传区域 */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className={cn(
          'relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200',
          'hover:border-primary-400 hover:bg-primary-50/50',
          uploading ? 'border-primary-400 bg-primary-50/50' : 'border-gray-200'
        )}
      >
        <input
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.md"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={uploading}
        />
        
        <div className="flex flex-col items-center gap-3">
          <div className={cn(
            'w-14 h-14 rounded-full flex items-center justify-center',
            uploading ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-400'
          )}>
            {uploading ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Upload className="w-6 h-6" />
            )}
          </div>
          
          <div>
            <p className="text-gray-700 font-medium">
              {uploading ? '正在上传并解析...' : '拖拽文件到此处，或点击上传'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              支持 PDF、Word、Excel、TXT 格式，单个文件最大50MB
            </p>
          </div>
        </div>
      </div>

      {/* 文件列表 */}
      {files.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-700">已上传文件 ({files.length})</h3>
          <div className="grid gap-2">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
              >
                <span className="text-2xl">{getFileIcon(file.type)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700 truncate">{file.name}</p>
                  <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                </div>
                <button
                  onClick={() => onRemove(file.id)}
                  className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="删除"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUploader;

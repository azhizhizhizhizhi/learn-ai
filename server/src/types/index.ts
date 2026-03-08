import { Request } from 'express';

export interface UploadedFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  content: string;
  path: string;
  uploadedAt: Date;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AnalysisResult {
  summary: string;
  keyPoints: string[];
  suggestions: string[];
  risks: string[];
}

export interface Report {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  files: string[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface FileUploadRequest extends Request {
  files?: Express.Multer.File[];
}

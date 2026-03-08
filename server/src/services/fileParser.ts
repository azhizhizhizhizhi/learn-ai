import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import WordExtractor from 'word-extractor';
import * as xlsx from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

export interface ParsedFile {
  name: string;
  content: string;
  type: string;
}

export class FileParser {
  /**
   * 解析PDF文件
   */
  static async parsePDF(filePath: string): Promise<string> {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdf(dataBuffer);
    return data.text;
  }

  /**
   * 解析Word文档 (.docx)
   */
  static async parseWordDocx(filePath: string): Promise<string> {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  /**
   * 解析旧版Word文档 (.doc)
   */
  static async parseWordDoc(filePath: string): Promise<string> {
    const extractor = new WordExtractor();
    const extracted = await extractor.extract(filePath);
    return extracted.getBody();
  }

  /**
   * 解析Excel文件
   */
  static async parseExcel(filePath: string): Promise<string> {
    const workbook = xlsx.readFile(filePath);
    let content = '';
    
    workbook.SheetNames.forEach((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      const csv = xlsx.utils.sheet_to_csv(sheet);
      content += `\n### Sheet: ${sheetName}\n${csv}\n`;
    });
    
    return content;
  }

  /**
   * 解析文本文件
   */
  static async parseText(filePath: string): Promise<string> {
    return fs.readFileSync(filePath, 'utf-8');
  }

  /**
   * 根据文件类型自动解析
   */
  static async parse(filePath: string, originalName: string): Promise<ParsedFile> {
    const ext = path.extname(originalName).toLowerCase();
    let content = '';
    let type = 'unknown';

    try {
      switch (ext) {
        case '.pdf':
          content = await this.parsePDF(filePath);
          type = 'pdf';
          break;
        case '.doc':
          content = await this.parseWordDoc(filePath);
          type = 'word';
          break;
        case '.docx':
          content = await this.parseWordDocx(filePath);
          type = 'word';
          break;
        case '.xls':
        case '.xlsx':
          content = await this.parseExcel(filePath);
          type = 'excel';
          break;
        case '.txt':
        case '.md':
          content = await this.parseText(filePath);
          type = 'text';
          break;
        default:
          // 尝试作为文本读取
          try {
            content = await this.parseText(filePath);
            type = 'text';
          } catch {
            throw new Error(`不支持的文件类型: ${ext}`);
          }
      }

      return {
        name: originalName,
        content: content.trim(),
        type
      };
    } catch (error) {
      throw new Error(`解析文件 ${originalName} 失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 批量解析文件
   */
  static async parseMultiple(files: Array<{ path: string; originalname: string }>): Promise<ParsedFile[]> {
    const results: ParsedFile[] = [];
    
    for (const file of files) {
      const parsed = await this.parse(file.path, file.originalname);
      results.push(parsed);
    }
    
    return results;
  }
}

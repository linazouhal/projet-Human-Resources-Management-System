
import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit'; 

@Injectable()
export class ExportsService {
  
  async exportEmployeesToExcel(employees: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
   
    return await workbook.xlsx.writeBuffer() as unknown as Buffer; 
  }

  async exportPayslipToPDF(payslip: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 }); 
      const chunks: any[] = []; 

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      
    });
  }
}


import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, WidthType, BorderStyle, AlignmentType, Header, Footer, PageNumber } from 'docx';

interface ProductItem {
  seq: number;
  name: string;
  spec: string;
  unit: string;
  quantity: number;
  maxPrice: number;
}

interface SupplierInfo {
  name: string;
  address: string;
  phone: string;
  bankName: string;
  bankAccount: string;
}

export async function generateBidResponseDocument(params: {
  projectName: string;
  projectNo: string;
  purchaser: string;
  agent: string;
  products: ProductItem[];
  supplierInfo: SupplierInfo;
  discount: number;
}): Promise<Buffer> {
  const { projectName, projectNo, purchaser, agent, products, supplierInfo, discount } = params;

  const doc = new Document({
    sections: [
      // 封面
      {
        properties: {},
        children: [
          new Paragraph({ spacing: { before: 2000 } }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: projectName, bold: true, size: 44 })]
          }),
          new Paragraph({ spacing: { before: 400 } }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: '竞争性磋商响应文件', bold: true, size: 36 })]
          }),
          new Paragraph({ spacing: { before: 800 } }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: `项目编号：${projectNo}`, size: 24 })]
          }),
          new Paragraph({ spacing: { before: 2000 } }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: `磋商供应商：${supplierInfo.name}`, size: 24 })]
          }),
          new Paragraph({ spacing: { before: 200 } }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: `${new Date().toLocaleDateString('zh-CN')}`, size: 24 })]
          }),
        ],
      },
      // 目录
      {
        properties: {},
        children: [
          new Paragraph({ text: '目    录', heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
          new Paragraph({ text: '一、磋商申请书', spacing: { before: 200 } }),
          new Paragraph({ text: '二、法定代表人身份证明书及授权委托书' }),
          new Paragraph({ text: '三、证明文件' }),
          new Paragraph({ text: '四、报价一览表' }),
          new Paragraph({ text: '五、磋商报价价格明细表' }),
          new Paragraph({ text: '六、技术性能响应表' }),
          new Paragraph({ text: '七、投标人基本情况表' }),
          new Paragraph({ text: '八、项目实施方案' }),
          new Paragraph({ text: '九、质量承诺及保障措施' }),
          new Paragraph({ text: '十、供货能力、产品来源渠道' }),
          new Paragraph({ text: '十一、类似业绩' }),
          new Paragraph({ text: '十二、供应商售后考核承诺' }),
        ],
      },
      // 一、磋商申请书
      {
        properties: {},
        children: [
          new Paragraph({ text: '一、磋商申请书', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: `致：${purchaser}`, size: 24 })] }),
          new Paragraph({ spacing: { before: 200 }, indent: { firstLine: 480 }, children: [new TextRun({ text: `我方仔细研究了${projectName}（项目编号：${projectNo}）项目竞争性磋商文件的全部内容，我方正式授权下述签字人全权代表${supplierInfo.name}参加磋商。`, size: 24 })] }),
          new Paragraph({ spacing: { before: 200 }, indent: { firstLine: 480 }, children: [new TextRun({ text: '据此申请书，签字人兹宣布同意如下：', size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, indent: { firstLine: 480 }, children: [new TextRun({ text: '1.我方同意将按竞争性磋商文件的规定履行合同责任和义务。', size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, indent: { firstLine: 480 }, children: [new TextRun({ text: '2.我方已详细审查全部竞争性磋商文件，包括修改文件以及全部参考资料和所有附件。', size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, indent: { firstLine: 480 }, children: [new TextRun({ text: '3.本次磋商自响应文件开启之日起有效期为60天。', size: 24 })] }),
          new Paragraph({ spacing: { before: 400 } }),
          new Paragraph({ children: [new TextRun({ text: '磋商供应商：', size: 24 }), new TextRun({ text: supplierInfo.name, size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, children: [new TextRun({ text: '地    址：', size: 24 }), new TextRun({ text: supplierInfo.address, size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, children: [new TextRun({ text: '电    话：', size: 24 }), new TextRun({ text: supplierInfo.phone, size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, children: [new TextRun({ text: '开户银行：', size: 24 }), new TextRun({ text: supplierInfo.bankName, size: 24 })] }),
          new Paragraph({ spacing: { before: 100 }, children: [new TextRun({ text: '银行账号：', size: 24 }), new TextRun({ text: supplierInfo.bankAccount, size: 24 })] }),
          new Paragraph({ spacing: { before: 200 }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: new Date().toLocaleDateString('zh-CN'), size: 24 })] }),
        ],
      },
      // 四、报价一览表
      {
        properties: {},
        children: [
          new Paragraph({ text: '四、报价一览表', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: `项目名称：${projectName}`, size: 24 })] }),
          new Paragraph({ children: [new TextRun({ text: `项目编号：${projectNo}`, size: 24 })] }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '磋商供应商名称', size: 22 })] })], width: { size: 25, type: WidthType.PERCENTAGE } }),
                  new TableCell({ columnSpan: 3, children: [new Paragraph({ children: [new TextRun({ text: supplierInfo.name, size: 22 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '磋商报价', size: 22 })] })] }),
                  new TableCell({ columnSpan: 3, children: [new Paragraph({ children: [new TextRun({ text: `下浮率 ${discount}%`, size: 22, bold: true })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '质保期', size: 22 })] })] }),
                  new TableCell({ columnSpan: 3, children: [new Paragraph({ children: [new TextRun({ text: '按磋商文件要求', size: 22 })] })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: '质量要求', size: 22 })] })] }),
                  new TableCell({ columnSpan: 3, children: [new Paragraph({ children: [new TextRun({ text: '符合国家、地方及行业现行执行标准', size: 22 })] })] }),
                ],
              }),
            ],
          }),
          new Paragraph({ spacing: { before: 200 }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: new Date().toLocaleDateString('zh-CN'), size: 24 })] }),
        ],
      },
      // 五、磋商报价价格明细表
      {
        properties: {},
        children: [
          new Paragraph({ text: '五、磋商报价价格明细表', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: `项目名称：${projectName}`, size: 24 })] }),
          new Paragraph({ children: [new TextRun({ text: `项目编号：${projectNo}`, size: 24 })] }),
          createProductTable(products, discount),
          new Paragraph({ spacing: { before: 400 }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: new Date().toLocaleDateString('zh-CN'), size: 24 })] }),
        ],
      },
      // 六、技术性能响应表
      {
        properties: {},
        children: [
          new Paragraph({ text: '六、技术性能响应表', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: '申请人应按所投产品的实际规格技术参数，对应磋商文件的要求如实、完整、准确地填写该表。', size: 22, italics: true })] }),
          createTechResponseTable(products),
          new Paragraph({ spacing: { before: 400 }, alignment: AlignmentType.RIGHT, children: [new TextRun({ text: new Date().toLocaleDateString('zh-CN'), size: 24 })] }),
        ],
      },
      // 八、项目实施方案
      {
        properties: {},
        children: [
          new Paragraph({ text: '八、项目实施方案', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: '一、配送方案及保障措施', heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: `我方承诺按照磋商文件要求，为${purchaser}提供及时、准确的配送服务。具体配送方案如下：`, size: 24 })] }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '1. 配送时间：接到采购人通知后24小时内送达指定地点。', size: 24 })] }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '2. 配送方式：专车配送，确保货物安全。', size: 24 })] }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '3. 保障措施：建立完善的库存管理制度，确保供货稳定。', size: 24 })] }),
          new Paragraph({ text: '二、售后服务方案', heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '1. 设立专门售后服务团队，7×24小时响应。', size: 24 })] }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '2. 质量问题产品，无条件退换。', size: 24 })] }),
          new Paragraph({ text: '三、应急方案', heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '针对紧急供货需求，我方制定了完善的应急响应机制，确保在突发情况下仍能按时供货。', size: 24 })] }),
        ],
      },
      // 九、质量承诺及保障措施
      {
        properties: {},
        children: [
          new Paragraph({ text: '九、质量承诺及保障措施', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: '一、产品质量承诺', heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '我方承诺所供产品符合国家质量标准及采购人要求，所有产品均提供合格证明及检验报告。', size: 24 })] }),
          new Paragraph({ text: '二、退换货服务方案', heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '对质量不合格或不符合要求的产品，我方承诺在收到通知后48小时内完成退换货处理。', size: 24 })] }),
          new Paragraph({ text: '三、违约及处罚措施', heading: HeadingLevel.HEADING_2, spacing: { before: 200 } }),
          new Paragraph({ indent: { firstLine: 480 }, children: [new TextRun({ text: '如我方未能按合同约定履行义务，愿意承担相应违约责任及处罚。', size: 24 })] }),
        ],
      },
    ],
  });

  return await Packer.toBuffer(doc);
}

function createProductTable(products: ProductItem[], discount: number): Table {
  const headerRow = new TableRow({
    children: [
      createTableCell('序号', 8),
      createTableCell('产品名称', 20),
      createTableCell('规格', 18),
      createTableCell('单位', 8),
      createTableCell('数量', 8),
      createTableCell('最高限价', 12),
      createTableCell('报价', 12),
      createTableCell('合计', 14),
    ],
  });

  const dataRows = products.map((p, i) => {
    const quotePrice = p.maxPrice * (1 - discount / 100);
    const total = quotePrice * p.quantity;
    return new TableRow({
      children: [
        createTableCell(String(p.seq || i + 1), 8),
        createTableCell(p.name, 20),
        createTableCell(p.spec, 18),
        createTableCell(p.unit, 8),
        createTableCell(String(p.quantity), 8),
        createTableCell(`¥${p.maxPrice.toFixed(2)}`, 12),
        createTableCell(`¥${quotePrice.toFixed(2)}`, 12),
        createTableCell(`¥${total.toFixed(2)}`, 14),
      ],
    });
  });

  const totalAmount = products.reduce((sum, p) => sum + p.maxPrice * (1 - discount / 100) * p.quantity, 0);
  const totalRow = new TableRow({
    children: [
      new TableCell({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '合计', bold: true, size: 20 })] })], columnSpan: 7 }),
      createTableCell(`¥${totalAmount.toFixed(2)}`, 14),
    ],
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows, totalRow],
  });
}

function createTechResponseTable(products: ProductItem[]): Table {
  const headerRow = new TableRow({
    children: [
      createTableCell('序号', 8),
      createTableCell('名称', 20),
      createTableCell('磋商文件要求', 25),
      createTableCell('投标产品参数', 25),
      createTableCell('偏离说明', 12),
      createTableCell('备注', 10),
    ],
  });

  const dataRows = products.slice(0, 20).map((p, i) => new TableRow({
    children: [
      createTableCell(String(p.seq || i + 1), 8),
      createTableCell(p.name, 20),
      createTableCell(p.spec, 25),
      createTableCell('响应', 25),
      createTableCell('无偏离', 12),
      createTableCell('', 10),
    ],
  }));

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows],
  });
}

function createTableCell(text: string, widthPercent: number): TableCell {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, size: 20 })] })],
  });
}

export async function generateAnalysisReport(params: {
  projectName: string;
  projectNo: string;
  analysisContent: string;
}): Promise<Buffer> {
  const { projectName, projectNo, analysisContent } = params;

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({ text: '投标分析报告', heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
        new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: `项目名称：${projectName}`, size: 24 })] }),
        new Paragraph({ children: [new TextRun({ text: `项目编号：${projectNo}`, size: 24 })] }),
        new Paragraph({ spacing: { before: 400 }, children: [new TextRun({ text: analysisContent, size: 24 })] }),
      ],
    }],
  });

  return await Packer.toBuffer(doc);
}

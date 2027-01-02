import { CHART_RATIO, drawChart } from "./reportImages";
import type { ReportBlock } from "./reportModel";

/** File Word (.docx) asli: teks, tabel, dan judulnya bisa disunting seperti dokumen biasa. */
const TWIP_MM = 56.7;
const EMU_MM = 36000;
const MARGIN = { left: 30, right: 25, top: 25, bottom: 25 };
const WIDTH = 210 - MARGIN.left - MARGIN.right;

const esc = (text: string) =>
  text
    // Karakter kendali tidak sah di XML dan membuat Word menolak filenya.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const run = (text: string, props = "") => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ""}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
const para = (content: string, props = "") => `<w:p>${props ? `<w:pPr>${props}</w:pPr>` : ""}${content}</w:p>`;

const graphic = (id: number, cx: number, cy: number) =>
  `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="Gambar ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;

const inlineImage = (id: number, widthMm: number, heightMm: number, alt: string) => {
  const [cx, cy] = [Math.round(widthMm * EMU_MM), Math.round(heightMm * EMU_MM)];
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Gambar ${id}" descr="${esc(alt)}"/>${graphic(id, cx, cy)}</wp:inline></w:drawing></w:r>`;
};

const pageImage = (id: number) => {
  const [cx, cy] = [210 * EMU_MM, 297 * EMU_MM];
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="1" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="Cover" descr="Cover laporan"/><wp:cNvGraphicFramePr/>${graphic(id, cx, cy)}</wp:anchor></w:drawing></w:r>`;
};

function table(block: Extract<ReportBlock, { type: "table" }>): string {
  const total = block.widths.reduce((a, b) => a + b, 0);
  const widths = block.widths.map((w) => Math.round((w / total) * WIDTH * TWIP_MM));
  const size = `<w:sz w:val="${block.small ? 13 : 18}"/>`;
  const pad = block.small ? 20 : 70;
  const row = (cells: string[], head: boolean) =>
    `<w:tr><w:trPr><w:cantSplit/>${head ? "<w:tblHeader/>" : ""}</w:trPr>${cells
      .map(
        (cell, i) =>
          `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="004281"/>' : ""}</w:tcPr>${para(
            run(cell, `${head ? "<w:b/>" : ""}${head ? '<w:color w:val="FFFFFF"/>' : ""}${size}`),
            `<w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/><w:jc w:val="${block.small ? "center" : "left"}"/>`,
          )}</w:tc>`,
      )
      .join("")}</w:tr>`;
  const border = (side: string) => `<w:${side} w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:tblBorders>${["top", "left", "bottom", "right", "insideH", "insideV"].map(border).join("")}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${pad}" w:type="dxa"/><w:right w:w="${pad}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${row(block.head, true)}${block.rows.map((r) => row(r, false)).join("")}</w:tbl>${para("", '<w:spacing w:after="60"/>')}`;
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W_NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';

const STYLES = `${XML}<w:styles ${W_NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="320" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${[1, 2]
  .map((n) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${n === 1 ? 240 : 140}" w:after="60"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${n === 1 ? 24 : 22}"/></w:rPr></w:style>`)
  .join("")}</w:styles>`;

export function buildReportDocx(blocks: ReportBlock[], cover: string | null): Blob {
  const images: { id: number; ext: "png" | "jpg"; data: Uint8Array }[] = [];
  const addImage = (url: string) => {
    const binary = atob(url.slice(url.indexOf(",") + 1));
    images.push({ id: images.length + 1, ext: url.startsWith("data:image/png") ? "png" : "jpg", data: Uint8Array.from(binary, (c) => c.charCodeAt(0)) });
    return images.length;
  };

  const body: string[] = [];
  if (cover) body.push(para(pageImage(addImage(cover))), para('<w:r><w:br w:type="page"/></w:r>'));
  for (const block of blocks) {
    switch (block.type) {
      case "title":
        body.push(para(run(block.text.toUpperCase(), '<w:b/><w:sz w:val="26"/>'), '<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="6" w:color="005BAA"/></w:pBdr><w:spacing w:after="160"/><w:jc w:val="center"/>'));
        break;
      case "h1":
      case "h2":
        body.push(para(run(block.text), `<w:pStyle w:val="Heading${block.type === "h1" ? 1 : 2}"/>`));
        break;
      case "p":
        body.push(para(run(block.text), '<w:ind w:firstLine="567"/><w:jc w:val="both"/>'));
        break;
      case "li": {
        const left = 480 + (block.marker.length - block.marker.trimStart().length) * 80;
        body.push(para(`${run(block.marker.trim())}<w:r><w:tab/></w:r>${run(block.text)}`, `<w:tabs><w:tab w:val="left" w:pos="${left}"/></w:tabs><w:spacing w:after="40"/><w:ind w:left="${left}" w:hanging="380"/><w:jc w:val="both"/>`));
        break;
      }
      case "chart": {
        const width = WIDTH * 0.88;
        const alt = `${block.chart.title}: ${block.chart.bars.map((b) => `${b.label} ${b.text}`).join(", ")}`;
        body.push(para(inlineImage(addImage(drawChart(block.chart)), width, width * CHART_RATIO, alt), '<w:spacing w:before="60" w:after="120" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/>'));
        break;
      }
      case "table":
        body.push(table(block));
        break;
      case "break":
        body.push(para('<w:r><w:br w:type="page"/></w:r>', '<w:spacing w:after="0"/>'));
        break;
    }
  }

  const mm = (value: number) => Math.round(value * TWIP_MM);
  const sect = `<w:sectPr><w:footerReference w:type="default" r:id="footer"/><w:pgSz w:w="${mm(210)}" w:h="${mm(297)}"/><w:pgMar w:top="${mm(MARGIN.top)}" w:right="${mm(MARGIN.right)}" w:bottom="${mm(MARGIN.bottom)}" w:left="${mm(MARGIN.left)}" w:header="600" w:footer="600" w:gutter="0"/><w:pgNumType w:start="${cover ? 0 : 1}"/>${cover ? "<w:titlePg/>" : ""}</w:sectPr>`;
  const footer = para('<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>', '<w:jc w:val="center"/>');
  const rel = (id: string, type: string, target: string) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
  const rels = (items: string) => `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items}</Relationships>`;
  const word = "application/vnd.openxmlformats-officedocument.wordprocessingml";

  const text = (value: string) => new TextEncoder().encode(value);
  return zip([
    { name: "[Content_Types].xml", data: text(`${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${word}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${word}.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${word}.footer+xml"/></Types>`) },
    { name: "_rels/.rels", data: text(rels(rel("doc", "officeDocument", "word/document.xml"))) },
    { name: "word/document.xml", data: text(`${XML}<w:document ${W_NS}><w:body>${body.join("")}${sect}</w:body></w:document>`) },
    { name: "word/styles.xml", data: text(STYLES) },
    { name: "word/footer1.xml", data: text(`${XML}<w:ftr ${W_NS}>${footer}</w:ftr>`) },
    { name: "word/_rels/document.xml.rels", data: text(rels(rel("styles", "styles", "styles.xml") + rel("footer", "footer", "footer1.xml") + images.map((i) => rel(`img${i.id}`, "image", `media/image${i.id}.${i.ext}`)).join(""))) },
    ...images.map((i) => ({ name: `word/media/image${i.id}.${i.ext}`, data: i.data })),
  ]);
}

// ---------------------------------------------------------------- pembungkus .docx (ZIP tanpa kompresi)

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(files: { name: string; data: Uint8Array }[]): Blob {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const header = (signature: number, fields: [number, 2 | 4][], name: Uint8Array) => {
    const out = new Uint8Array(4 + fields.reduce((sum, [, size]) => sum + size, 0) + name.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, signature, true);
    let at = 4;
    for (const [value, size] of fields) {
      if (size === 2) view.setUint16(at, value, true);
      else view.setUint32(at, value, true);
      at += size;
    }
    out.set(name, at);
    return out;
  };
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    // versi, penanda, metode (0 = tanpa kompresi), jam, tanggal (1 Jan 1980), CRC, ukuran, ukuran, panjang nama, tambahan
    const common: [number, 2 | 4][] = [[20, 2], [0, 2], [0, 2], [0, 2], [0x21, 2], [crc32(file.data), 4], [file.data.length, 4], [file.data.length, 4], [name.length, 2], [0, 2]];
    const local = header(0x04034b50, common, name);
    central.push(header(0x02014b50, [[20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]], name));
    parts.push(local, file.data);
    offset += local.length + file.data.length;
  }
  const size = central.reduce((sum, c) => sum + c.length, 0);
  const end = header(0x06054b50, [[0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2]], new Uint8Array());
  return new Blob([...parts, ...central, end] as BlobPart[], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}

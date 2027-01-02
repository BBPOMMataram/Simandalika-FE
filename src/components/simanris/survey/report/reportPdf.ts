import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { CHART_RATIO, drawChart } from "./reportImages";
import type { ReportBlock } from "./reportModel";

const PAGE = { width: 210, height: 297, left: 30, right: 25, top: 25, bottom: 25 };
const WIDTH = PAGE.width - PAGE.left - PAGE.right;
const LINE = 6.2;
const PT = 0.3528;

/** Huruf bawaan PDF tidak punya semua simbol; yang umum diganti, sisanya dibuang. */
const clean = (text: string) =>
  text
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[→➜]/g, "->")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7e\u00a1-\u00ff–—‘’“”•…€™\n]/g, "");

/** PDF A4 tegak. cover: gambar satu halaman penuh, atau null. */
export function buildReportPdf(blocks: ReportBlock[], cover: string | null): Blob {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  if (cover) {
    doc.addImage(cover, "JPEG", 0, 0, PAGE.width, PAGE.height);
    doc.addPage();
  }
  let y = PAGE.top;
  const limit = PAGE.height - PAGE.bottom;
  const room = (height: number) => {
    if (y + height > limit && y > PAGE.top) {
      doc.addPage();
      y = PAGE.top;
    }
  };
  const font = (size: number, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(20, 20, 20);
  };

  // Diukur tanpa perapatan huruf, karena teksnya juga digambar tanpa itu; kalau tidak, spasi antarkata bisa hilang.
  const textWidth = (text: string) => doc.getStringUnitWidth(text, { doKerning: false }) * doc.getFontSize() * PT;

  /** Rata kiri-kanan, kecuali baris terakhir. */
  const paragraph = (text: string, x: number, width: number, firstIndent = 0) => {
    const words = clean(text).split(/\s+/).filter(Boolean);
    const space = textWidth(" ");
    let line: string[] = [];
    let used = 0;
    let first = true;
    const flush = (last: boolean) => {
      room(LINE);
      const indent = first ? firstIndent : 0;
      const gap = last || line.length < 2 ? space : (width - indent - line.reduce((sum, w) => sum + textWidth(w), 0)) / (line.length - 1);
      let cx = x + indent;
      for (const word of line) {
        doc.text(word, cx, y + 4.4);
        cx += textWidth(word) + gap;
      }
      y += LINE;
      first = false;
      line = [];
      used = 0;
    };
    for (let word of words) {
      // Alamat web atau kata yang lebih panjang dari satu baris dipotong supaya tidak keluar kertas.
      while (textWidth(word) > width) {
        if (line.length) flush(false);
        let n = word.length;
        while (n > 1 && textWidth(word.slice(0, n)) > width) n--;
        line = [word.slice(0, n)];
        word = word.slice(n);
        flush(true);
      }
      const w = textWidth(word);
      if (line.length && used + space + w > width - (first ? firstIndent : 0)) flush(false);
      used += (line.length ? space : 0) + w;
      line.push(word);
    }
    if (line.length) flush(true);
  };

  blocks.forEach((block, i) => {
    const next = blocks[i + 1];
    // Judul tidak ditinggal sendirian di bawah halaman.
    const keep = next?.type === "chart" ? WIDTH * CHART_RATIO + 10 : LINE * 2;
    switch (block.type) {
      case "title": {
        font(13, true);
        const lines = doc.splitTextToSize(clean(block.text).toUpperCase(), WIDTH) as string[];
        lines.forEach((line) => {
          doc.text(line, PAGE.left + WIDTH / 2, y + 5, { align: "center" });
          y += 7;
        });
        doc.setDrawColor(0, 91, 170);
        doc.setLineWidth(0.6);
        doc.line(PAGE.left, y + 2, PAGE.left + WIDTH, y + 2);
        y += 8;
        break;
      }
      case "h1":
      case "h2": {
        const size = block.type === "h1" ? 12 : 11;
        font(size, true);
        const lines = doc.splitTextToSize(clean(block.text), WIDTH) as string[];
        room(lines.length * LINE + 4 + keep);
        if (y > PAGE.top) y += block.type === "h1" ? 4 : 2;
        lines.forEach((line) => {
          doc.text(line, PAGE.left, y + 4.4);
          y += LINE;
        });
        y += 1;
        break;
      }
      case "p":
        font(11);
        paragraph(block.text, PAGE.left, WIDTH, 10);
        y += 1.5;
        break;
      case "li": {
        font(11);
        const indent = (block.marker.length - block.marker.trimStart().length) * 1.2;
        room(LINE);
        doc.text(clean(block.marker.trim()), PAGE.left + 2 + indent, y + 4.4);
        paragraph(block.text, PAGE.left + 9 + indent, WIDTH - 9 - indent);
        y += 0.5;
        break;
      }
      case "chart": {
        const width = WIDTH * 0.88;
        const height = width * CHART_RATIO;
        room(height + 4);
        doc.addImage(drawChart(block.chart), "PNG", PAGE.left + (WIDTH - width) / 2, y + 1, width, height, undefined, "FAST");
        y += height + 5;
        break;
      }
      case "table": {
        const total = block.widths.reduce((a, b) => a + b, 0);
        const size = block.small ? 6.5 : 9;
        room(24);
        autoTable(doc, {
          startY: y + 1,
          margin: { left: PAGE.left, right: PAGE.right, top: PAGE.top, bottom: PAGE.bottom },
          head: [block.head.map(clean)],
          body: block.rows.map((row) => row.map(clean)),
          theme: "grid",
          rowPageBreak: "avoid",
          styles: { font: "helvetica", fontSize: size, cellPadding: block.small ? 0.8 : 1.6, textColor: [20, 20, 20], lineColor: [148, 163, 184], lineWidth: 0.15, halign: block.small ? "center" : "left" },
          headStyles: { fillColor: [0, 66, 129], textColor: [255, 255, 255], fontStyle: "bold" },
          columnStyles: Object.fromEntries(block.widths.map((w, n) => [n, { cellWidth: (w / total) * WIDTH }])),
        });
        y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
        break;
      }
      case "break":
        doc.addPage();
        y = PAGE.top;
        break;
    }
  });

  const offset = cover ? 1 : 0;
  const pages = doc.getNumberOfPages();
  for (let p = 1 + offset; p <= pages; p++) {
    doc.setPage(p);
    font(9);
    doc.text(String(p - offset), PAGE.width / 2, PAGE.height - 12 + 9 * PT, { align: "center" });
  }
  return doc.output("blob");
}

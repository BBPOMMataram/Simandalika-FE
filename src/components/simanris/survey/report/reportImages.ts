import type { SurveyReportContent } from "../../types";
import type { ChartSpec } from "./reportModel";

/** Grafik dan cover digambar sekali menjadi gambar, lalu dipakai sama persis di pratinjau, PDF, dan Word. */
const FONT = "Arial, Helvetica, sans-serif";

export const CHART_RATIO = 0.5;
export const A4_RATIO = 297 / 210;

function canvas(width: number, height: number) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("Browser ini tidak bisa menggambar grafik.");
  return { el, ctx };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const cut = lines.slice(0, maxLines);
  cut[maxLines - 1] = `${cut[maxLines - 1].replace(/[.,;]?$/, "")}…`;
  return cut;
}

const chartCache = new Map<string, string>();

export function drawChart(spec: ChartSpec): string {
  const key = JSON.stringify(spec);
  const cached = chartCache.get(key);
  if (cached) return cached;

  const W = 1400;
  const H = W * CHART_RATIO;
  const { el, ctx } = canvas(W, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  let top = 62;
  ctx.fillStyle = "#0f172a";
  ctx.font = `bold 34px ${FONT}`;
  for (const line of wrap(ctx, spec.title, W - 120, 2)) {
    ctx.fillText(line, W / 2, top);
    top += 40;
  }
  if (spec.subtitle) {
    ctx.fillStyle = "#475569";
    ctx.font = `25px ${FONT}`;
    for (const line of wrap(ctx, spec.subtitle, W - 140, 2)) {
      ctx.fillText(line, W / 2, top);
      top += 32;
    }
  }

  const left = 60;
  const right = W - 60;
  const slot = (right - left) / Math.max(1, spec.bars.length);
  ctx.font = `25px ${FONT}`;
  const labels = spec.bars.map((b) => wrap(ctx, b.label, slot - 18, 4));
  const labelHeight = Math.max(1, ...labels.map((l) => l.length)) * 30 + 22;
  const base = H - labelHeight - 14;
  const peak = top + 40;
  const max = spec.max ?? Math.max(1, ...spec.bars.map((b) => b.value));

  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 4; i++) {
    const y = base - ((base - peak) * i) / 4;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
  }
  spec.bars.forEach((bar, i) => {
    const center = left + slot * (i + 0.5);
    const width = Math.min(190, slot * 0.56);
    const height = (base - peak) * (bar.value / max);
    ctx.fillStyle = "#005baa";
    ctx.fillRect(center - width / 2, base - height, width, height);
    ctx.fillStyle = "#0f172a";
    ctx.font = `bold 27px ${FONT}`;
    ctx.fillText(bar.text, center, base - height - 12);
    ctx.fillStyle = "#334155";
    ctx.font = `25px ${FONT}`;
    labels[i].forEach((line, n) => ctx.fillText(line, center, base + 34 + n * 30));
  });
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(left, base);
  ctx.lineTo(right, base);
  ctx.stroke();

  const url = el.toDataURL("image/png");
  if (chartCache.size > 80) chartCache.clear();
  chartCache.set(key, url);
  return url;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
    img.src = src;
  });
}

const COVER_W = 1240;
const COVER_H = 1754;

/** Cover otomatis A4. Logo boleh kosong bila gagal dimuat. */
export function drawCover(cover: SurveyReportContent["cover"], logo: HTMLImageElement | null): string {
  const { el, ctx } = canvas(COVER_W, COVER_H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, COVER_W, COVER_H);

  const shape = (color: string, points: [number, number][]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
  };
  shape("#e6f1fa", [[COVER_W, 0], [COVER_W, 900], [620, 0]]);
  shape("#8cc63f", [[0, 1390], [COVER_W, 1180], [COVER_W, 1215], [0, 1425]]);
  shape("#005baa", [[0, 1425], [COVER_W, 1215], [COVER_W, COVER_H], [0, COVER_H]]);

  if (logo) {
    const h = 210;
    ctx.drawImage(logo, 100, 100, (logo.naturalWidth / logo.naturalHeight) * h, h);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#004281";
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText("BALAI BESAR POM DI MATARAM", 100, 375);
  ctx.font = `bold 92px ${FONT}`;
  ctx.fillText("LAPORAN", 100, 600);
  ctx.fillStyle = "#8cc63f";
  ctx.fillRect(100, 634, 170, 12);

  ctx.fillStyle = "#1e293b";
  let size = 62;
  let lines: string[] = [];
  do {
    ctx.font = `bold ${size}px ${FONT}`;
    lines = wrap(ctx, cover.title ?? "", 980, 99);
    size -= 4;
  } while (lines.length * (size + 4) * 1.25 > 470 && size > 30);
  lines.forEach((line, i) => ctx.fillText(line, 100, 740 + i * (size + 4) * 1.25));

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 120px ${FONT}`;
  ctx.fillText(cover.year ?? "", 100, 1610);
  if (cover.maker) {
    ctx.textAlign = "right";
    ctx.font = `30px ${FONT}`;
    ctx.fillText("Dibuat oleh:", COVER_W - 100, 1555);
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(wrap(ctx, cover.maker, 620, 1)[0] ?? "", COVER_W - 100, 1610);
  }
  return el.toDataURL("image/jpeg", 0.9);
}

/** Gambar cover dari pengguna: dikecilkan, diletakkan utuh di kertas A4 putih. */
export async function prepareCoverImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png"].includes(file.type)) throw new Error("Pilih gambar JPG atau PNG.");
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const { el, ctx } = canvas(COVER_W, COVER_H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, COVER_W, COVER_H);
    const scale = Math.min(COVER_W / img.naturalWidth, COVER_H / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (COVER_W - w) / 2, (COVER_H - h) / 2, w, h);
    return el.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

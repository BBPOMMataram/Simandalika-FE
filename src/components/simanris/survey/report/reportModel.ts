import type { SurveyOptionStat, SurveyReportContent, SurveyReportItem, SurveyReportReady } from "../../types";

/**
 * Isi laporan dirangkai sekali menjadi daftar blok, lalu dipakai bersama oleh pratinjau, PDF, dan Word
 * supaya ketiganya selalu sama.
 */
export interface ChartSpec {
  title: string;
  subtitle?: string;
  /** Batas atas sumbu; dipakai untuk nilai rata-rata skala 5. */
  max?: number;
  bars: { label: string; value: number; text: string }[];
}

export type ReportBlock = { itemId?: string } & (
  | { type: "title"; text: string }
  | { type: "h1"; text: string }
  | { type: "h2"; text: string }
  | { type: "p"; text: string }
  | { type: "li"; marker: string; text: string }
  | { type: "chart"; chart: ChartSpec }
  /** widths: bagian lebar tiap kolom, totalnya bebas. */
  | { type: "table"; head: string[]; rows: string[][]; widths: number[]; small?: boolean }
  | { type: "break" }
);

const decimal = (value: number, digits: number) => value.toFixed(digits).replace(".", ",");
const percent = (value: number) => `${decimal(value, 1).replace(/,0$/, "")}%`;

export const itemText = (item: SurveyReportItem, auto: Record<string, string>) =>
  item.auto && !item.edited ? auto[item.auto] ?? "" : item.text ?? "";

const countBars = (items: { label: string; count: number; percentage: number }[]) =>
  items.map((i) => ({ label: i.label, value: i.count, text: `${i.count} (${percent(i.percentage)})` }));

/** Grafik untuk satu kunci data; null bila kunci itu berupa tabel atau datanya tidak ada. */
export function chartFor(key: string, report: SurveyReportReady): ChartSpec | null {
  const { results } = report;
  const [kind, value] = key.split(":");
  if (kind === "function") return { title: "Responden menurut Fungsi", bars: countBars(results.respondents_by_function ?? []) };
  if (kind === "tenure") return { title: "Responden menurut Masa Kerja", bars: countBars(results.respondents_by_tenure ?? []) };
  if (kind === "kendala" && results.kendala) return { title: "Kendala Utama", bars: countBars(results.kendala.options) };
  if (kind === "aspect") {
    const aspect = results.aspects?.find((a) => a.key === value);
    return aspect ? { title: aspect.title, bars: countBars(aspect.buckets) } : null;
  }
  if (kind === "question") {
    const q = results.questions?.find((x) => x.number === Number(value));
    return q && q.options.length > 0 ? { title: `Pertanyaan ${q.number}`, subtitle: q.text, bars: countBars(q.options) } : null;
  }
  if (kind === "likert_sections" && results.likert) {
    return { title: "Nilai Rata-rata per Bagian (skala 1-5)", max: 5, bars: results.likert.sections.map((s) => ({ label: s.title, value: s.mean, text: decimal(s.mean, 2) })) };
  }
  if (kind === "section") {
    const questions = (results.questions ?? []).filter((q) => q.section_code === value && q.mean !== null);
    return questions.length > 0
      ? { title: `${questions[0].section_title} (skala 1-5)`, max: 5, bars: questions.map((q) => ({ label: `Soal ${q.number}`, value: q.mean ?? 0, text: decimal(q.mean ?? 0, 2) })) }
      : null;
  }
  return null;
}

function tableBlocks(key: string, report: SurveyReportReady): ReportBlock[] {
  const { results } = report;
  const questions = results.questions ?? [];
  const isLikert = Boolean(results.likert);
  const optionRows = (no: string, name: string, options: Pick<SurveyOptionStat, "label" | "count" | "percentage">[]) =>
    options.map((o, i) => [i === 0 ? no : "", i === 0 ? name : "", o.label, String(o.count), percent(o.percentage)]);

  if (key === "recap_aspects") {
    return [
      {
        type: "table",
        head: ["No", "Aspek yang dinilai", "Pilihan jawaban", "Jumlah", "Persentase"],
        widths: [7, 36, 32, 11, 14],
        rows: (results.aspects ?? []).flatMap((a, i) => optionRows(String(i + 1), a.title, a.buckets)),
      },
    ];
  }
  if (key === "recap_questions") {
    const scored = questions.filter((q) => q.options.length > 0);
    if (isLikert) {
      const scale = scored[0]?.options ?? [];
      return [
        { type: "p", text: `Keterangan: ${scale.map((o) => `${o.value} = ${o.label}`).join("; ")}. Angka di tabel adalah jumlah orang yang memilih.` },
        {
          type: "table",
          head: ["No", "Pernyataan", ...scale.map((o) => o.value), "Rata-rata"],
          widths: [7, 46, ...scale.map(() => 7), 12],
          rows: scored.map((q) => [String(q.number), q.text, ...q.options.map((o) => String(o.count)), q.mean === null ? "-" : decimal(q.mean, 2)]),
        },
      ];
    }
    return [
      {
        type: "table",
        head: ["No", "Pertanyaan", "Pilihan jawaban", "Jumlah", "Persentase"],
        widths: [7, 40, 28, 11, 14],
        rows: scored.flatMap((q) => optionRows(String(q.number), q.text, q.options)),
      },
    ];
  }
  if (key === "answers") {
    const numbers = questions.filter((q) => q.options.length > 0).map((q) => q.number);
    const code = (value: string | null | undefined) => (value === "other" ? "L" : value ?? "-");
    return [
      { type: "p", text: `Satu baris untuk satu responden tanpa nama. Judul kolom adalah nomor pertanyaan, isinya ${isLikert ? "nilai 1 sampai 5" : "huruf pilihan jawaban pada daftar pertanyaan (L = Lainnya)"}.` },
      {
        type: "table",
        small: true,
        head: ["No", ...numbers.map(String)],
        widths: [1.4, ...numbers.map(() => 1)],
        rows: report.answer_rows.map((row, i) => [String(i + 1), ...numbers.map((n) => code(row[String(n)]))]),
      },
    ];
  }
  if (key === "suggestions") {
    const list = results.suggestions ?? [];
    return list.length > 0 ? list.map((s) => ({ type: "li" as const, marker: "•", text: s.text })) : [{ type: "p", text: "Tidak ada masukan atau saran." }];
  }
  if (key === "questionnaire") {
    const blocks: ReportBlock[] = [];
    let section = "";
    for (const q of questions) {
      if (q.section_code !== section) {
        section = q.section_code;
        blocks.push({ type: "h2", text: `Bagian ${section}. ${q.section_title}` });
        if (isLikert && blocks.length === 1) blocks.push({ type: "p", text: `Pilihan jawaban semua pernyataan: ${q.options.map((o) => `${o.value} = ${o.label}`).join("; ")}.` });
      }
      blocks.push({ type: "li", marker: `${q.number}.`, text: q.text });
      if (!isLikert) q.options.forEach((o) => blocks.push({ type: "li", marker: o.value === "other" ? "     L." : `     ${o.value}.`, text: o.label }));
    }
    return blocks;
  }
  return [];
}

/** Baris "- teks" menjadi poin, "1. teks" menjadi bernomor, sisanya paragraf. */
export function textBlocks(text: string): ReportBlock[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): ReportBlock => {
      const bullet = /^[-•*]\s+(.+)$/.exec(line);
      if (bullet) return { type: "li", marker: "•", text: bullet[1] };
      const numbered = /^(\d{1,2})[.)]\s+(.+)$/.exec(line);
      if (numbered) return { type: "li", marker: `${numbered[1]}.`, text: numbered[2] };
      return { type: "p", text: line };
    });
}

/** Huruf urut bagian utama; lampiran tidak memakai huruf. */
export function sectionLabels(content: SurveyReportContent): string[] {
  let n = 0;
  return content.sections.map((s) => (s.appendix ? "" : String.fromCharCode(65 + n++)));
}

function itemBlocks(item: SurveyReportItem, report: SurveyReportReady): ReportBlock[] {
  const chart = item.data ? chartFor(item.data, report) : null;
  return [
    ...(chart ? [{ type: "chart" as const, chart }] : []),
    ...textBlocks(itemText(item, report.auto_texts)),
    ...(item.data && !chart ? tableBlocks(item.data, report) : []),
  ];
}

export function buildBlocks(content: SurveyReportContent, report: SurveyReportReady): ReportBlock[] {
  const labels = sectionLabels(content);
  const tag = (blocks: ReportBlock[], itemId: string) => blocks.map((b) => ({ ...b, itemId }));
  return [
    { type: "title", text: content.title, itemId: "title" },
    ...content.sections.flatMap((s, i) => [
      ...(s.appendix ? [{ type: "break" as const }] : []),
      ...tag([{ type: "h1", text: labels[i] ? `${labels[i]}. ${s.title}` : s.title }, ...itemBlocks(s, report)], s.id),
      ...s.children.flatMap((c, n) => tag([{ type: "h2", text: `${n + 1}. ${c.title}` }, ...itemBlocks(c, report)], c.id)),
    ]),
  ];
}

/** Bagian tanpa tulisan, grafik, maupun sub-bagian. */
export function emptyItems(content: SurveyReportContent, report: SurveyReportReady): SurveyReportItem[] {
  const blank = (item: SurveyReportItem) => itemBlocks(item, report).length === 0;
  return content.sections.flatMap((s) => [...(s.children.length === 0 && blank(s) ? [s] : []), ...s.children.filter(blank)]);
}

/** Pilihan grafik dan tabel untuk satu bagian. */
export function dataOptions(report: SurveyReportReady): { group: string; options: { value: string; label: string }[] }[] {
  const { results } = report;
  const likert = results.likert;
  return [
    {
      group: "Grafik ringkasan",
      options: [
        { value: "function", label: "Responden menurut fungsi" },
        { value: "tenure", label: "Responden menurut masa kerja" },
        ...(results.aspects ?? []).map((a) => ({ value: `aspect:${a.key}`, label: a.title })),
        ...(likert ? [{ value: "likert_sections", label: "Nilai rata-rata per bagian" }, ...likert.sections.map((s) => ({ value: `section:${s.code}`, label: `Nilai rata-rata: ${s.title}` }))] : []),
        ...(results.kendala ? [{ value: "kendala", label: "Kendala utama" }] : []),
      ],
    },
    {
      group: "Grafik satu pertanyaan",
      options: (results.questions ?? []).filter((q) => q.options.length > 0).map((q) => ({ value: `question:${q.number}`, label: `${q.number}. ${q.text}` })),
    },
    {
      group: "Tabel",
      options: [
        ...(results.aspects?.length ? [{ value: "recap_aspects", label: "Rekapitulasi per aspek" }] : []),
        { value: "recap_questions", label: "Rekapitulasi semua pertanyaan" },
        ...(results.suggestions?.length ? [{ value: "suggestions", label: "Semua masukan dan saran" }] : []),
        { value: "answers", label: "Jawaban responden (tanpa nama)" },
        { value: "questionnaire", label: "Daftar pertanyaan" },
      ],
    },
  ];
}

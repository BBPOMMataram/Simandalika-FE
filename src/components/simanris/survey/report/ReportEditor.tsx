"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ImageUp, Loader2, Plus, Trash2 } from "lucide-react";
import type { SurveyReportContent, SurveyReportItem, SurveyReportReady, SurveyReportSection } from "../../types";
import { inputClass, secondaryButton } from "../../proposal/shared";
import { useConfirm } from "../../shared/ConfirmDialog";
import { prepareCoverImage } from "./reportImages";
import { dataOptions, itemText, sectionLabels } from "./reportModel";

const label = "block text-xs font-semibold text-slate-700";
const iconButton = "rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30";

const newId = () => `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const blank = (title: string): SurveyReportItem => ({ id: newId(), title, text: "", auto: null, edited: true, data: null });

function move<T>(list: T[], from: number, step: number): T[] {
  const to = from + step;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function ReportEditor({
  content,
  report,
  coverImage,
  activeId,
  emptyIds,
  onActive,
  onChange,
  onCoverImage,
}: {
  content: SurveyReportContent;
  report: SurveyReportReady;
  coverImage: string | null;
  activeId: string | null;
  emptyIds: Set<string>;
  onActive: (id: string | null) => void;
  onChange: (content: SurveyReportContent) => void;
  onCoverImage: (image: string | null) => void;
}) {
  const confirmAction = useConfirm();
  const labels = sectionLabels(content);
  const setSections = (sections: SurveyReportSection[]) => onChange({ ...content, sections });
  const setSection = (index: number, patch: Partial<SurveyReportSection>) => setSections(content.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)));

  const remove = async (item: SurveyReportItem, childCount: number, apply: () => void) => {
    const ok = await confirmAction({
      action: "danger",
      title: `Hapus "${item.title || "tanpa judul"}" dari laporan?`,
      message: childCount > 0 ? `${childCount} sub-bagian di dalamnya ikut terhapus. Jawaban survei tidak berubah.` : "Hanya dihapus dari laporan. Jawaban survei tidak berubah.",
      confirmLabel: "Ya, hapus",
    });
    if (ok) apply();
  };

  const addSection = () => {
    const section: SurveyReportSection = { ...blank("Bagian baru"), appendix: false, children: [] };
    // Bagian baru diletakkan sebelum lampiran.
    const at = content.sections.findIndex((s) => s.appendix);
    const next = [...content.sections];
    next.splice(at === -1 ? next.length : at, 0, section);
    setSections(next);
    onActive(section.id);
  };

  return (
    <div className="space-y-2">
      <Row title="Cover" open={activeId === "cover"} onToggle={() => onActive(activeId === "cover" ? null : "cover")}>
        <CoverFields content={content} coverImage={coverImage} onChange={onChange} onCoverImage={onCoverImage} />
      </Row>
      <Row title="Judul laporan" open={activeId === "title"} onToggle={() => onActive(activeId === "title" ? null : "title")}>
        <textarea rows={3} maxLength={300} aria-label="Judul laporan" value={content.title} onChange={(e) => onChange({ ...content, title: e.target.value })} className={inputClass} />
      </Row>

      {content.sections.map((section, i) => (
        <div key={section.id} className="space-y-1.5">
          <Row
            title={`${labels[i] ? `${labels[i]}. ` : ""}${section.title || "Tanpa judul"}`}
            empty={emptyIds.has(section.id)}
            open={activeId === section.id}
            onToggle={() => onActive(activeId === section.id ? null : section.id)}
          >
            <ItemFields item={section} report={report} onChange={(patch) => setSection(i, patch)} />
            <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-2">
              <button type="button" className={iconButton} disabled={i === 0} onClick={() => setSections(move(content.sections, i, -1))} aria-label="Geser ke atas" title="Geser ke atas">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" className={iconButton} disabled={i === content.sections.length - 1} onClick={() => setSections(move(content.sections, i, 1))} aria-label="Geser ke bawah" title="Geser ke bawah">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={iconButton}
                disabled={content.sections.length === 1}
                onClick={() => void remove(section, section.children.length, () => setSections(content.sections.filter((s) => s.id !== section.id)))}
                aria-label="Hapus bagian"
                title="Hapus bagian"
              >
                <Trash2 className="h-4 w-4 text-red-700" />
              </button>
              <button
                type="button"
                className={`ml-auto ${secondaryButton}`}
                disabled={section.children.length >= 40}
                onClick={() => {
                  const child = blank("Sub-bagian baru");
                  setSection(i, { children: [...section.children, child] });
                  onActive(child.id);
                }}
              >
                <Plus className="h-4 w-4" /> Sub-bagian
              </button>
            </div>
          </Row>
          {section.children.length > 0 && (
            <div className="ml-4 space-y-1.5 border-l-2 border-slate-100 pl-3">
              {section.children.map((child, n) => (
                <Row
                  key={child.id}
                  title={`${n + 1}. ${child.title || "Tanpa judul"}`}
                  empty={emptyIds.has(child.id)}
                  open={activeId === child.id}
                  onToggle={() => onActive(activeId === child.id ? null : child.id)}
                >
                  <ItemFields item={child} report={report} onChange={(patch) => setSection(i, { children: section.children.map((c) => (c.id === child.id ? { ...c, ...patch } : c)) })} />
                  <div className="mt-3 flex items-center gap-1 border-t border-slate-100 pt-2">
                    <button type="button" className={iconButton} disabled={n === 0} onClick={() => setSection(i, { children: move(section.children, n, -1) })} aria-label="Geser ke atas" title="Geser ke atas">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" className={iconButton} disabled={n === section.children.length - 1} onClick={() => setSection(i, { children: move(section.children, n, 1) })} aria-label="Geser ke bawah" title="Geser ke bawah">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className={iconButton}
                      onClick={() => void remove(child, 0, () => setSection(i, { children: section.children.filter((c) => c.id !== child.id) }))}
                      aria-label="Hapus sub-bagian"
                      title="Hapus sub-bagian"
                    >
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </button>
                  </div>
                </Row>
              ))}
            </div>
          )}
        </div>
      ))}
      <button type="button" onClick={addSection} disabled={content.sections.length >= 30} className={`w-full ${secondaryButton}`}>
        <Plus className="h-4 w-4" /> Tambah Bagian
      </button>
    </div>
  );
}

function Row({ title, empty = false, open, onToggle, children }: { title: string; empty?: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className={`rounded-xl border bg-white ${open ? "border-[#005baa]" : "border-slate-200"}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-slate-800">
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {empty && <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">Belum diisi</span>}
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="border-t border-slate-100 p-3">{children}</div>}
    </div>
  );
}

function ItemFields({ item, report, onChange }: { item: SurveyReportItem; report: SurveyReportReady; onChange: (patch: Partial<SurveyReportItem>) => void }) {
  const isAuto = Boolean(item.auto) && !item.edited;
  const value = itemText(item, report.auto_texts);
  // Masukan asli yang bisa dikutip ke tulisan PIC.
  const quotes =
    item.auto === "suggestions" || item.data === "suggestions"
      ? (report.results.suggestions ?? []).map((s) => s.text)
      : item.data === "kendala"
        ? report.results.kendala?.other_texts ?? []
        : [];

  const setData = (data: string | null) => {
    const sentence = data && report.auto_texts[data] ? data : null;
    // Tulisan PIC tidak ditimpa; yang masih kosong memakai kalimat dari grafik barunya.
    const keepsText = !isAuto && value.trim() !== "";
    onChange({ data, auto: sentence, edited: keepsText || !sentence, text: keepsText ? value : "" });
  };

  return (
    <div className="space-y-3">
      <label className={label}>
        Judul
        <input maxLength={200} value={item.title} onChange={(e) => onChange({ title: e.target.value })} className={`mt-1 ${inputClass}`} />
      </label>
      <label className={label}>
        Grafik atau tabel
        <select value={item.data ?? ""} onChange={(e) => setData(e.target.value || null)} className={`mt-1 ${inputClass}`}>
          <option value="">Tidak ada</option>
          {dataOptions(report).map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label.length > 90 ? `${o.label.slice(0, 90)}…` : o.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div>
        <label className={label}>
          Penjelasan
          <textarea rows={Math.min(12, Math.max(5, Math.ceil(value.length / 70)))} maxLength={20000} value={value} onChange={(e) => onChange({ text: e.target.value, edited: true })} className={`mt-1 ${inputClass}`} />
        </label>
        <p className="mt-1 text-xs text-slate-500">Awali baris dengan tanda - untuk poin, atau 1. untuk nomor.</p>
        {isAuto && <p className="mt-1 text-xs text-[#004281]">Kalimat ini dibuat otomatis dari hasil survei. Silakan diubah atau ditambahi.</p>}
        {item.auto && item.edited && (
          <button type="button" onClick={() => onChange({ edited: false, text: "" })} className="mt-1 text-xs font-semibold text-[#005baa] hover:underline">
            Kembalikan ke kalimat otomatis
          </button>
        )}
      </div>
      {quotes.length > 0 && (
        <details className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
          <summary className="cursor-pointer font-semibold">Jawaban tertulis responden ({quotes.length})</summary>
          <p className="mt-1.5 text-slate-500">Pilih yang mau dimasukkan. Hapus dulu nama orang bila ada.</p>
          <ul className="mt-1.5 max-h-60 space-y-1.5 overflow-y-auto">
            {quotes.map((text, i) => (
              <li key={i} className="flex items-start gap-2 rounded-md bg-white p-2">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{text}</span>
                <button type="button" onClick={() => onChange({ text: `${value.trimEnd()}\n- ${text.replace(/\s+/g, " ").trim()}`.trimStart(), edited: true })} className="shrink-0 font-semibold text-[#005baa] hover:underline">
                  Masukkan
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

const COVER_MODES: [SurveyReportContent["cover"]["mode"], string][] = [
  ["auto", "Cover otomatis"],
  ["image", "Gambar sendiri"],
  ["none", "Tanpa cover"],
];

function CoverFields({
  content,
  coverImage,
  onChange,
  onCoverImage,
}: {
  content: SurveyReportContent;
  coverImage: string | null;
  onChange: (content: SurveyReportContent) => void;
  onCoverImage: (image: string | null) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { cover } = content;
  const set = (patch: Partial<SurveyReportContent["cover"]>) => onChange({ ...content, cover: { ...cover, ...patch } });

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onCoverImage(await prepareCoverImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gambar tidak bisa dibaca.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {COVER_MODES.map(([mode, text]) => (
          <label key={mode} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs ${cover.mode === mode ? "border-[#005baa] bg-blue-50 font-semibold text-[#004281]" : "border-slate-300 text-slate-700"}`}>
            <input type="radio" name="report-cover" checked={cover.mode === mode} onChange={() => set({ mode })} className="accent-[#005baa]" />
            {text}
          </label>
        ))}
      </div>
      {cover.mode === "auto" && (
        <>
          <label className={label}>
            Judul di cover
            <textarea rows={2} maxLength={200} value={cover.title ?? ""} onChange={(e) => set({ title: e.target.value })} className={`mt-1 ${inputClass}`} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              Dibuat oleh
              <input maxLength={100} value={cover.maker ?? ""} onChange={(e) => set({ maker: e.target.value })} className={`mt-1 ${inputClass}`} />
            </label>
            <label className={label}>
              Tahun
              <input maxLength={20} value={cover.year ?? ""} onChange={(e) => set({ year: e.target.value })} className={`mt-1 ${inputClass}`} />
            </label>
          </div>
        </>
      )}
      {cover.mode === "image" && (
        <div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" aria-label="Gambar cover" onChange={(e) => void pick(e.target.files?.[0])} />
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className={secondaryButton}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />}
            {coverImage ? "Ganti gambar" : "Pilih gambar"}
          </button>
          <p className="mt-1 text-xs text-slate-500">JPG atau PNG, sebaiknya ukuran A4 tegak. Gambar memenuhi satu halaman pertama.</p>
          {error && <p className="mt-1 text-xs text-red-700" role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}

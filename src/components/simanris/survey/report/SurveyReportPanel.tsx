"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { FileDown, FileText, Loader2, RotateCcw, Save } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../../lib/simanrisApi";
import type { SurveyCampaignSummary, SurveyReportContent, SurveyReportReady } from "../../types";
import { formatDateWita, primaryButton, secondaryButton } from "../../proposal/shared";
import { useConfirm } from "../../shared/ConfirmDialog";
import { useToast } from "../../shared/Toast";
import { useUnsavedChanges } from "../../shared/useUnsavedChanges";
import { SuppressedNotice } from "../SurveyResultsPanel";
import { ReportEditor } from "./ReportEditor";
import { ReportPreview } from "./ReportPreview";
import { drawCover, loadImage } from "./reportImages";
import { buildBlocks, emptyItems } from "./reportModel";

const LOGO = "/assets/images/bpomri_without_label.png";

/** Tab Susun Laporan di menu Laporan Survei (PIC Balai): susun laporan hasil survei, simpan drafnya, lalu unduh PDF atau Word. */
export function SurveyReportPanel({ campaign, onDirtyChange }: { campaign: SurveyCampaignSummary; onDirtyChange: (dirty: boolean) => void }) {
  const [report, setReport] = useState<SurveyReportReady | null>(null);
  const [suppressed, setSuppressed] = useState<string | null>(null);
  const [content, setContent] = useState<SurveyReportContent | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"pdf" | "docx" | null>(null);
  const confirmAction = useConfirm();
  const toast = useToast();
  // Peringatan saat menutup tab atau pindah menu; pindah tab dan kampanye ditangani SurveyReportView lewat onDirtyChange.
  useUnsavedChanges(dirty);
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await simanrisApi.getSurveyReport(campaign.id);
      if (data.suppressed) {
        setSuppressed(data.message);
        return;
      }
      setReport(data);
      setContent(data.content);
      setCoverImage(data.cover_image);
      setDirty(false);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat laporan."));
    }
  }, [campaign.id]);

  useEffect(() => {
    void load();
    // Tanpa logo, cover otomatis tetap bisa dibuat.
    loadImage(LOGO).then(setLogo).catch(() => setLogo(null));
  }, [load]);

  // Pratinjau boleh menyusul sedikit supaya mengetik tetap lancar.
  const shown = useDeferredValue(content);
  const blocks = useMemo(() => (report && shown ? buildBlocks(shown, report) : []), [report, shown]);
  const empty = useMemo(() => (report && shown ? emptyItems(shown, report) : []), [report, shown]);
  const emptyIds = useMemo(() => new Set(empty.map((i) => i.id)), [empty]);
  const coverSpec = shown?.cover;
  const cover = useMemo(() => {
    if (!coverSpec || coverSpec.mode === "none") return null;
    return coverSpec.mode === "image" ? coverImage : drawCover(coverSpec, logo);
  }, [coverSpec, coverImage, logo]);

  const edit = (next: SurveyReportContent) => {
    setContent(next);
    setDirty(true);
  };

  const pickFromPreview = useCallback((id: string) => {
    setActiveId(id);
    setTimeout(() => document.getElementById("report-editor")?.querySelector('[aria-expanded="true"]')?.scrollIntoView({ block: "nearest" }), 0);
  }, []);

  const pickFromEditor = (id: string | null) => {
    setActiveId(id);
    // Hanya kotak pratinjau yang digulir, bukan seluruh halaman.
    const box = document.getElementById("report-preview");
    const target = id ? document.getElementById(`pratinjau-${id}`) : null;
    if (box && id === "cover") box.scrollTo({ top: 0 });
    else if (box && target) box.scrollTo({ top: target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 16 });
  };

  const save = async () => {
    if (!content || !report) return;
    if (!content.title.trim() || content.sections.some((s) => !s.title.trim() || s.children.some((c) => !c.title.trim()))) {
      setError("Masih ada judul yang kosong. Isi dulu judulnya, lalu simpan lagi.");
      return;
    }
    setError(null);
    try {
      const ok = await confirmAction({
        action: "update",
        entity: "draf laporan",
        target: campaign.title,
        onConfirm: async () => {
          const saved = await simanrisApi.saveSurveyReport(campaign.id, { version: report.version, content, cover_image: content.cover.mode === "image" ? coverImage : null });
          setReport({ ...report, ...saved });
          setDirty(false);
        },
      });
      if (ok) toast.success("Draf laporan disimpan.");
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal menyimpan draf. Isian Anda masih ada, silakan coba lagi."));
    }
  };

  const reset = async () => {
    if (!report) return;
    const ok = await confirmAction({
      action: "danger",
      title: "Kembalikan ke susunan awal?",
      message: "Semua perubahan tulisan dan susunan di layar diganti isi awal. Draf yang tersimpan baru berubah setelah Anda menekan Simpan Draf.",
      confirmLabel: "Ya, kembalikan",
    });
    if (!ok) return;
    setActiveId(null);
    setCoverImage(null);
    edit(report.default_content);
  };

  const download = async (type: "pdf" | "docx") => {
    if (!report || !content) return;
    setError(null);
    const missing = emptyItems(content, report);
    const noCover = content.cover.mode === "image" && !coverImage;
    if (missing.length > 0 || noCover) {
      const ok = await confirmAction({
        action: "danger",
        title: "Laporan belum lengkap. Tetap unduh?",
        message: [
          missing.length > 0 ? `Masih kosong: ${missing.map((m) => m.title).join(", ")}. Judulnya tetap muncul tanpa isi.` : "",
          noCover ? "Gambar cover belum dipilih, jadi file tanpa cover." : "",
        ].filter(Boolean).join(" "),
        confirmLabel: "Tetap unduh",
        cancelLabel: "Lengkapi dulu",
      });
      if (!ok) return;
    }
    setBusy(type);
    try {
      const current = buildBlocks(content, report);
      const image = content.cover.mode === "none" ? null : content.cover.mode === "image" ? coverImage : drawCover(content.cover, logo);
      const blob = type === "pdf" ? (await import("./reportPdf")).buildReportPdf(current, image) : (await import("./reportDocx")).buildReportDocx(current, image);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Laporan_Hasil_Survei_MR_${campaign.year}.${type}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error(err);
      setError("File laporan gagal dibuat. Silakan coba lagi.");
    } finally {
      setBusy(null);
    }
  };

  if (suppressed) return <SuppressedNotice message={suppressed} />;
  if (!report || !content) {
    return error ? (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
        {error}{" "}
        <button type="button" onClick={() => void load()} className="font-semibold underline">
          Coba lagi
        </button>
      </div>
    ) : (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-[#005baa]" /> Menyiapkan laporan...
      </div>
    );
  }

  const total = report.results.total_responses;
  const grown = report.saved_response_count !== null && report.saved_response_count !== total;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {dirty ? <span className="font-semibold text-amber-800">Ada perubahan yang belum disimpan.</span> : report.saved_at ? `Draf disimpan ${formatDateWita(report.saved_at, true)} WITA${report.saved_by_name ? ` oleh ${report.saved_by_name}` : ""}.` : "Susunan awal sudah disiapkan dari hasil survei. Silakan lengkapi."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void reset()} className={secondaryButton}>
            <RotateCcw className="h-4 w-4" /> Susunan Awal
          </button>
          <button type="button" onClick={() => void download("docx")} disabled={busy !== null} className={secondaryButton}>
            {busy === "docx" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} Unduh Word
          </button>
          <button type="button" onClick={() => void download("pdf")} disabled={busy !== null} className={secondaryButton}>
            {busy === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Unduh PDF
          </button>
          <button type="button" onClick={() => void save()} disabled={!dirty} className={primaryButton}>
            <Save className="h-4 w-4" /> Simpan Draf
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
      {campaign.status === "open" && <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">Survei masih dibuka, jadi angkanya masih bisa berubah. Sebaiknya laporan akhir diunduh setelah survei ditutup.</p>}
      {grown && (
        <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Responden berubah dari {report.saved_response_count} menjadi {total} sejak draf disimpan. Grafik dan kalimat otomatis sudah ikut berubah, tetapi tulisan yang Anda ubah sendiri perlu dicek lagi.
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div id="report-editor" className="xl:max-h-[calc(100vh-11rem)] xl:overflow-y-auto xl:pr-1">
          <ReportEditor content={content} report={report} coverImage={coverImage} activeId={activeId} emptyIds={emptyIds} onActive={pickFromEditor} onChange={edit} onCoverImage={(image) => { setCoverImage(image); setDirty(true); }} />
        </div>
        <div id="report-preview" className="rounded-2xl bg-slate-100 p-3 sm:p-5 xl:max-h-[calc(100vh-11rem)] xl:overflow-y-auto">
          <ReportPreview blocks={blocks} cover={cover} activeId={activeId} emptyIds={emptyIds} onPick={pickFromPreview} />
        </div>
      </div>
    </div>
  );
}

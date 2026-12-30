"use client";

import { useState } from "react";
import { Download, Loader2, Pencil, Trash2 } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { RiskDetailModal } from "../shared/RiskDetailModal";
import type { ManrisProposalItem, ManrisRecapData, ManrisRecapDecision } from "../types";
import { ReferenceRiskList, VerificationPill, reportChangeText, type ManrisRow } from "./ManrisRecapPanel";
import { DocLink } from "./RiskProposalStages";
import { Modal, formatDateWita, primaryButton, secondaryButton } from "./shared";

type Tab = "report" | "decisions" | "reference";

/** Detail satu fungsi: laporan Katim, hasil rapat, dan daftar risiko periode sebelumnya. */
export function ManrisFunctionDetail({
  recap,
  row,
  onClose,
  onEdit,
  onDelete,
}: {
  recap: ManrisRecapData;
  row: ManrisRow;
  onClose: () => void;
  onEdit: (item: ManrisProposalItem) => void;
  onDelete: (item: ManrisProposalItem) => void;
}) {
  const { fn, report } = row;
  const decided = fn.approved.length + fn.managed.length;
  // Dibuka di bagian pertama yang ada isinya.
  const [tab, setTab] = useState<Tab>(report ? "report" : decided > 0 ? "decisions" : "reference");
  const [riskId, setRiskId] = useState<number | null>(null);

  const tabs: { key: Tab; label: string }[] = [
    { key: "report", label: "Usulan Katim" },
    { key: "decisions", label: `Hasil rapat (${decided})` },
    { key: "reference", label: `Risiko ${recap.reference_period?.period_name ?? "periode sebelumnya"} (${fn.reference_total ?? 0})` },
  ];

  return (
    <>
      <Modal
        wide
        title={`Manris ${fn.function_name}`}
        subtitle={recap.period.period_name}
        onClose={() => (riskId ? setRiskId(null) : onClose())}
        footer={
          <>
            {report?.can_delete && (
              <button type="button" onClick={() => onDelete(report)} className={`${secondaryButton} text-red-600`}>
                <Trash2 className="h-4 w-4" /> Hapus usulan
              </button>
            )}
            {report?.can_edit && (
              <button type="button" onClick={() => onEdit(report)} className={secondaryButton}>
                <Pencil className="h-4 w-4" /> Ubah usulan
              </button>
            )}
            <button type="button" onClick={onClose} className={primaryButton}>Tutup</button>
          </>
        }
      >
        <div role="tablist" className="mb-4 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${tab === t.key ? "bg-white text-[#004281] shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "report" && (report ? <ReportDetail item={report} /> : <Empty>Katim belum mengisi Usulan Manris untuk periode ini.</Empty>)}

        {tab === "decisions" &&
          (decided === 0 ? (
            <Empty>Belum ada usulan risiko yang diputuskan setelah rapat.</Empty>
          ) : (
            <div className="space-y-5">
              <DecisionGroup title="Manris tingkat Balai" items={fn.approved} />
              <DecisionGroup title="Dikelola fungsi" items={fn.managed} />
            </div>
          ))}

        {tab === "reference" &&
          (fn.reference_risks.length > 0 ? (
            <>
              <p className="mb-1 px-2 text-xs text-slate-500">Klik risiko untuk melihat penyebab, dampak, pengendalian, dan rencana tindaknya.</p>
              <ReferenceRiskList risks={fn.reference_risks} onOpen={setRiskId} />
            </>
          ) : (
            <Empty>
              {fn.reference_total ? `Tercatat ${fn.reference_total} risiko, tetapi Excel periode itu belum diunggah sehingga daftarnya belum ada.` : "Belum ada daftar risiko periode sebelumnya."}
            </Empty>
          ))}
      </Modal>
      <RiskDetailModal riskId={riskId} highMin={recap.high_level_min} onClose={() => setRiskId(null)} />
    </>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-2 py-10 text-center text-sm text-slate-500">{children}</p>;
}

function DecisionGroup({ title, items }: { title: string; items: ManrisRecapDecision[] }) {
  if (items.length === 0) return null;
  const line = (label: string, value: string | null) =>
    value && (
      <div className="grid gap-0.5 sm:grid-cols-[120px_1fr]">
        <dt className="text-xs font-semibold text-slate-500 sm:pt-0.5">{label}</dt>
        <dd className="whitespace-pre-line text-sm text-slate-700">{value}</dd>
      </div>
    );
  return (
    <section>
      <h3 className="px-2 text-sm font-bold text-slate-800">{title} ({items.length})</h3>
      <ul className="divide-y divide-slate-100">
        {items.map((r) => (
          <li key={r.id} className="px-2 py-3">
            <p className="text-sm font-semibold text-slate-900">{r.risk_description}</p>
            <p className="mt-0.5 text-xs tabular-nums text-slate-500">Inheren {r.inherent_level}, residual {r.residual_level}</p>
            <dl className="mt-2 space-y-1.5">
              {line("Penyebab", r.cause)}
              {line("Dampak", r.potential_impact)}
              {line("Upaya", r.treatment)}
              {line("Target waktu", r.target_date && formatDateWita(r.target_date))}
              {line("Harapan", r.expectation)}
            </dl>
            {r.minutes_link && <div className="mt-2 text-xs"><DocLink href={r.minutes_link}>Notulensi</DocLink></div>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReportDetail({ item }: { item: ManrisProposalItem }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    if (!item.notulensi_file) return;
    setDownloading(true);
    setError(null);
    try {
      await simanrisApi.downloadManrisNotulensi(item.id, item.notulensi_file.original_name ?? "notulensi");
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengunduh berkas notulensi."));
    } finally {
      setDownloading(false);
    }
  };

  const row = (label: string, value: React.ReactNode) => (
    <div className="grid gap-1 px-2 py-2 sm:grid-cols-[180px_1fr]">
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{value}</dd>
    </div>
  );

  return (
    <>
      {error && <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
      <dl className="divide-y divide-slate-100">
        {row("Jumlah risiko", <span className="font-semibold">{item.total_risks}</span>)}
        {row("Perubahan", reportChangeText(item))}
        {item.change_summary && row("Ringkasan perubahan", <span className="whitespace-pre-line">{item.change_summary}</span>)}
        {row("Link data dukung", <DocLink href={item.supporting_drive_link}>Buka folder data dukung</DocLink>)}
        {row("Notulensi (teks)", item.notulensi_text ? <span className="whitespace-pre-line">{item.notulensi_text}</span> : "-")}
        {row("Link notulensi", <DocLink href={item.notulensi_link}>Buka link notulensi</DocLink>)}
        {row(
          "Berkas notulensi",
          item.notulensi_file ? (
            <button type="button" onClick={() => void download()} disabled={downloading} className="inline-flex items-center gap-1.5 font-medium text-[#005baa] hover:underline">
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              {item.notulensi_file.original_name}
            </button>
          ) : (
            "-"
          )
        )}
        {row(
          "Status",
          <span className="flex flex-wrap items-center gap-2">
            <VerificationPill status={item.verification_status} />
            {item.verified_by_name && <span className="text-xs text-slate-500">oleh {item.verified_by_name} · {formatDateWita(item.verified_at)}</span>}
          </span>
        )}
        {item.verification_notes && row("Catatan", <span className="whitespace-pre-line">{item.verification_notes}</span>)}
        {row("Penginput", `${item.submitted_by_name}${item.submitted_by_function_name ? ` · ${item.submitted_by_function_name}` : ""}`)}
        {row("Terakhir diubah", `${formatDateWita(item.updated_at, true)}${item.updated_by_name ? ` oleh ${item.updated_by_name}` : ""}`)}
      </dl>
    </>
  );
}

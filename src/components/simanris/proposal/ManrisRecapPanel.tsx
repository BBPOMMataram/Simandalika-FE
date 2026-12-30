"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { RiskDetailModal } from "../shared/RiskDetailModal";
import {
  MANRIS_VERIFICATION_LABELS,
  MANRIS_VERIFICATION_STYLES,
  type ManrisProposalItem,
  type ManrisRecapData,
  type ManrisRecapFunction,
  type ManrisVerificationStatus,
} from "../types";
import { Modal, primaryButton, secondaryButton } from "./shared";

export function VerificationPill({ status }: { status: ManrisVerificationStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${MANRIS_VERIFICATION_STYLES[status] ?? ""}`}>
      {MANRIS_VERIFICATION_LABELS[status] ?? status}
    </span>
  );
}

/** Perubahan yang dilaporkan, dalam satu baris pendek. */
export function reportChangeText(r: { change_type: string; change_type_label: string; new_risk_count: number; modified_risk_count: number }): string {
  if (r.change_type === "same_as_last_year") return "Tidak ada perubahan";
  const parts: string[] = [];
  if (r.new_risk_count > 0) parts.push(`${r.new_risk_count} baru`);
  if (r.modified_risk_count > 0) parts.push(`${r.modified_risk_count} berubah`);
  return parts.join(", ") || r.change_type_label;
}

/** Daftar risiko periode acuan. Tiap risiko bisa diklik untuk melihat rinciannya. */
export function ReferenceRiskList({ risks, onOpen }: { risks: ManrisRecapFunction["reference_risks"]; onOpen: (id: number) => void }) {
  return (
    <ul className="divide-y divide-slate-100">
      {risks.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onOpen(r.id)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-[#eef5fc]">
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-slate-800">{r.risk_event}</span>
              <span className="mt-0.5 block text-xs tabular-nums text-slate-500">
                {r.risk_code ? `${r.risk_code}, ` : ""}inheren {r.inherent_level ?? "-"}, residual {r.residual_level ?? "-"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Daftar risiko acuan sebagai jendela sendiri, dipakai dari form isian. */
export function ReferenceRisksModal({ periodName, fn, highMin, onClose }: { periodName: string; fn: ManrisRecapFunction; highMin: number; onClose: () => void }) {
  const [riskId, setRiskId] = useState<number | null>(null);
  return (
    <>
      <Modal
        wide
        title={`Risiko ${periodName}`}
        subtitle={`${fn.function_name}, ${fn.reference_total} risiko. Klik untuk melihat rinciannya.`}
        onClose={() => (riskId ? setRiskId(null) : onClose())}
        footer={<button type="button" onClick={onClose} className={primaryButton}>Kembali ke isian</button>}
      >
        <ReferenceRiskList risks={fn.reference_risks} onOpen={setRiskId} />
      </Modal>
      <RiskDetailModal riskId={riskId} highMin={highMin} onClose={() => setRiskId(null)} />
    </>
  );
}

export interface ManrisRow {
  fn: ManrisRecapFunction;
  /** Laporan lengkap dari Katim, null bila belum diisi. */
  report: ManrisProposalItem | null;
}

/** Satu baris per fungsi: jumlah periode sebelumnya, usulan Katim, dan hasil rapat. */
export function ManrisTable({
  recap,
  rows,
  onDetail,
  onVerify,
  onEdit,
}: {
  recap: ManrisRecapData;
  rows: ManrisRow[];
  onDetail: (functionId: number) => void;
  onVerify: (item: ManrisProposalItem) => void;
  onEdit: (item: ManrisProposalItem) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
          <tr>
            <th className="px-5 py-3">Fungsi</th>
            <th className="px-5 py-3">{recap.reference_period?.period_name ?? "Periode sebelumnya"}</th>
            <th className="px-5 py-3">Usulan Katim</th>
            <th className="px-5 py-3">Status</th>
            <th className="px-5 py-3">Hasil rapat</th>
            <th className="px-5 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-5 py-12 text-center text-slate-500">Tidak ada fungsi untuk filter ini.</td>
            </tr>
          )}
          {rows.map(({ fn, report }) => (
            <tr key={fn.function_id}>
              <td className="px-5 py-3.5 font-semibold text-slate-800">{fn.function_name}</td>
              <td className="whitespace-nowrap px-5 py-3.5 tabular-nums text-slate-700">
                {fn.reference_total === null ? <span className="text-slate-500">Belum ada</span> : `${fn.reference_total} risiko`}
              </td>
              <td className="px-5 py-3.5 text-slate-700">
                {report ? (
                  <>
                    <span className="font-semibold tabular-nums text-slate-900">{report.total_risks} risiko</span>
                    <span className="block text-xs text-slate-600">{reportChangeText(report)}</span>
                  </>
                ) : (
                  <span className="text-slate-500">-</span>
                )}
              </td>
              <td className="px-5 py-3.5">
                {report ? (
                  <VerificationPill status={report.verification_status} />
                ) : (
                  <span className="inline-flex whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Belum diisi</span>
                )}
              </td>
              <td className="px-5 py-3.5 text-slate-700">
                {fn.approved.length + fn.managed_count === 0 ? (
                  <span className="text-slate-500">Belum ada</span>
                ) : (
                  <>
                    <span className="block tabular-nums">{fn.approved.length} tingkat Balai</span>
                    <span className="block text-xs tabular-nums text-slate-600">{fn.managed_count} dikelola fungsi</span>
                  </>
                )}
              </td>
              <td className="px-5 py-3.5">
                <div className="flex justify-end gap-2">
                  {report?.can_verify ? (
                    <button type="button" onClick={() => onVerify(report)} className={report.verification_status === "pending" ? primaryButton : secondaryButton}>
                      {report.verification_status === "pending" ? "Tinjau" : "Ubah status"}
                    </button>
                  ) : (
                    report?.can_edit && (
                      <button type="button" onClick={() => onEdit(report)} className={secondaryButton}>Ubah</button>
                    )
                  )}
                  <button type="button" onClick={() => onDetail(fn.function_id)} className={secondaryButton} aria-label={`Detail ${fn.function_name}`}>Detail</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

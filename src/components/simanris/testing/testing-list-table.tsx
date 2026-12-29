"use client";

import { useState } from "react";
import type { PaginatedData, TestingListItem } from "../types";
import { RiskLevelBadge } from "../shared/RiskLevelBadge";
import { TestingStatusBadge } from "./testing-status-badge";
import { primaryButton, secondaryButton } from "../proposal/shared";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  Paperclip,
  User,
} from "lucide-react";

interface TestingListTableProps {
  records: PaginatedData<TestingListItem>;
  loading?: boolean;
  onSelectRisk: (riskRecordId: number) => void;
  onPageChange: (page: number) => void;
  /** Mode PIC Balai: tombol membuka formulir untuk ditinjau, bukan diisi. */
  review?: boolean;
  /** false: hanya melihat (Pimpinan), tidak ada ajakan meninjau. */
  canReview?: boolean;
}

export function TestingListTable({
  records,
  loading = false,
  onSelectRisk,
  onPageChange,
  review = false,
  canReview = true,
}: TestingListTableProps) {
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  const toggleExpand = (id: number) => {
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const list = records?.data || [];

  if (!loading && list.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#005baa]">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-base font-bold text-slate-800">
          Tidak ada data untuk pilihan ini
        </h3>
        <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          Yang tampil hanya risiko dengan level inheren atau residual ≥ 16. Coba pilih periode atau status lain.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
            <tr>
              <th className="py-3.5 px-3 w-12 text-center">#</th>
              <th className="py-3.5 px-3 w-32">Kode Risiko</th>
              <th className="py-3.5 px-3 w-28 text-center">Level</th>
              <th className="py-3.5 px-3 min-w-52">Aktivitas Pengendalian</th>
              <th className="py-3.5 px-3 w-32 text-center">Status</th>
              <th className="py-3.5 px-3 w-44">Hasil Pengujian</th>
              <th className="py-3.5 px-3 w-28 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <div className="inline-flex items-center gap-2">
                    <span className="loading loading-spinner loading-sm text-[#005baa]"></span>
                    <span>Memuat daftar aktivitas pengendalian...</span>
                  </div>
                </td>
              </tr>
            ) : (
              list.map((r, idx) => {
                const isExpanded = !!expandedRows[r.id];
                const status = r.testing_status;
                const t = r.testing;
                const rowNum =
                  (records.current_page - 1) * records.per_page + idx + 1;

                return (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-50/70 transition-colors group"
                  >
                    {/* Row Num */}

                    <td className="py-3.5 px-3 text-center font-medium text-slate-400">
                      {rowNum}
                    </td>

                    {/* Kode Risiko */}
                    <td className="py-3.5 px-3">
                      <span className="font-extrabold text-[#004281] block">
                        {r.risk_code || "-"}
                      </span>
                      <span className="block text-xs text-slate-600">{r.function_name}</span>
                      <span className="block text-xs text-slate-400">
                        Baris {r.source_row}
                      </span>
                    </td>

                    {/* Inherent Level */}
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <RiskLevelBadge level={r.inherent_level} />
                        <span className="text-xs text-slate-400">
                          Residual {r.residual_level ?? "-"}
                        </span>
                      </div>
                    </td>

                    {/* Aktivitas Pengendalian */}
                    <td className="py-3.5 px-3">
                      <div className="space-y-1">
                        <p
                          className={`text-slate-800 leading-relaxed font-medium whitespace-pre-line ${
                            !isExpanded ? "line-clamp-2" : ""
                          }`}
                        >
                          {r.existing_controls || (
                            <span className="text-slate-400 italic">
                              Belum tersedia di file Excel
                            </span>
                          )}
                        </p>

                        {/* Collapsible toggle & Atribut Pengendalian preview */}
                        {r.control_attributes && (
                          <div className="pt-1">
                            {isExpanded ? (
                              <div className="rounded-lg bg-blue-50/60 p-2.5 border border-blue-100 mt-2 text-xs text-blue-900">
                                <span className="font-bold block mb-0.5">
                                  Atribut Pengendalian (Kolom P):
                                </span>
                                <p className="whitespace-pre-line">
                                  {r.control_attributes}
                                </p>
                              </div>
                            ) : null}

                            <button
                              type="button"
                              onClick={() => toggleExpand(r.id)}
                              className="text-xs font-bold text-[#005baa] hover:underline inline-flex items-center gap-0.5 mt-0.5"
                            >
                              {isExpanded ? (
                                <>
                                  Tutup detail <ChevronUp className="h-3 w-3" />
                                </>
                              ) : (
                                <>
                                  Lihat selengkapnya{" "}
                                  <ChevronDown className="h-3 w-3" />
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3 text-center">
                      <TestingStatusBadge status={status} />
                    </td>

                    {/* Hasil Pengujian */}
                    <td className="py-3.5 px-3 text-xs">
                      {t &&
                      t.sample_count !== null &&
                      t.sample_count !== undefined ? (
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-800">
                            Sampel: <b>{t.sample_count}</b> (
                            {t.compliant_sample_count ?? 0} sesuai,{" "}
                            <span
                              className={
                                (t.non_compliant_sample_count ?? 0) > 0
                                  ? "text-amber-700 font-bold"
                                  : "text-slate-500"
                              }
                            >
                              {t.non_compliant_sample_count ?? 0} deviasi
                            </span>
                            )
                          </div>
                          {t.control_effectiveness_conclusion && (
                            <div className={`text-xs font-semibold ${t.control_effectiveness_conclusion === "Efektif" ? "text-green-700" : "text-red-700"}`}>
                              {t.control_effectiveness_conclusion}
                            </div>
                          )}
                          {(r.supporting_link ||
                            (r.supporting_files_count ?? 0) > 0 ||
                            (t as any)?.supporting_link) && (
                            <div className="flex items-center gap-1 text-xs text-blue-700 font-semibold mt-0.5">
                              <Paperclip className="h-3 w-3 text-[#005baa] shrink-0" />
                              <span>
                                {(r.supporting_files_count ?? 0) > 0
                                  ? `${r.supporting_files_count} berkas data dukung`
                                  : "Tautan data dukung"}
                              </span>
                            </div>
                          )}
                          {(t.updated_by || (t as any)?.created_by) && (
                            <div className="text-xs text-slate-600 font-semibold flex items-center gap-1 mt-1 pt-1 border-t border-slate-100">
                              <User className="h-2.5 w-2.5 text-slate-400 shrink-0" />
                              <span
                                className="truncate max-w-[130px]"
                                title={`Petugas entry: ${t.updated_by || (t as any)?.created_by}`}
                              >
                                {t.updated_by || (t as any)?.created_by}
                              </span>
                            </div>
                          )}
                          {t.updated_at && (
                            <div className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5 shrink-0" />
                              <span>{t.updated_at.split(" ")[0]}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">
                          Belum ada pengujian
                        </span>
                      )}
                    </td>

                    {/* Action Button */}
                    <td className="py-3.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => onSelectRisk(r.id)}
                        className={`${
                          (review ? canReview && status === "waiting" : r.can_edit !== false) ? primaryButton : secondaryButton
                        } whitespace-nowrap`}
                      >
                        {review
                          ? canReview && status === "waiting" ? "Tinjau" : "Lihat"
                          : r.can_edit === false ? "Lihat" : status === "not_started" ? "Isi" : status === "revision" ? "Perbaiki" : "Lanjutkan"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {records.total > records.per_page && (
        <div className="flex flex-wrap items-center justify-between border-t border-slate-200 bg-slate-50/50 px-5 py-3 gap-2 text-xs text-slate-600">
          <div>
            Menampilkan <b>{records.from ?? 0}</b> – <b>{records.to ?? 0}</b>{" "}
            dari <b>{records.total}</b> aktivitas pengendalian
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={records.current_page <= 1}
              onClick={() => onPageChange(records.current_page - 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="px-2 font-bold text-[#004281]">
              Hal {records.current_page} dari {records.last_page}
            </span>
            <button
              type="button"
              disabled={records.current_page >= records.last_page}
              onClick={() => onPageChange(records.current_page + 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, FileSpreadsheet, Loader2 } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { ReadOnlyBanner, StatCard, formatDateWita, inputClass, secondaryButton } from "../proposal/shared";
import { TestingDetailModal } from "../testing/testing-detail-modal";
import { TestingListTable } from "../testing/testing-list-table";
import { TestingStatusBadge } from "../testing/testing-status-badge";
import { TESTING_STATUS_LABELS, type TestingListResponse, type TestingMonitoringData, type TestingMonitoringRow, type TestingStatus } from "../types";

const STATUSES = Object.keys(TESTING_STATUS_LABELS) as TestingStatus[];

/**
 * Tinjau Pengujian (PIC Balai, Pimpinan): ringkasan per fungsi, lalu daftar risikonya.
 * Meninjau (setujui, minta perbaikan, buka ulang) dilakukan di formulir pengujian yang sama.
 * Pimpinan membuka halaman yang sama tanpa tombol meninjau.
 */
export function TestingMonitoringView() {
  const { can } = useSimanrisActor();
  const canView = can("testing.monitor");

  const [data, setData] = useState<TestingMonitoringData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [periodId, setPeriodId] = useState("");
  const [selected, setSelected] = useState<TestingMonitoringRow | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await simanrisApi.getTestingMonitoring({ period_id: periodId }));
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat data pengujian."));
    }
  }, [periodId]);

  useEffect(() => {
    if (canView) void load();
  }, [canView, load]);

  if (!canView) return <ReadOnlyBanner>Menu ini hanya untuk PIC Balai dan Pimpinan.</ReadOnlyBanner>;

  if (selected) {
    return (
      <FunctionTestings
        row={selected}
        onBack={() => {
          setSelected(null);
          void load();
        }}
      />
    );
  }

  const totals = data?.totals;

  return (
    <div className="space-y-5">
      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Wajib diuji" value={totals?.total_eligible ?? "…"} tone="slate" />
        <StatCard label="Menunggu Tinjauan" value={totals?.waiting ?? "…"} />
        <StatCard label="Perlu Perbaikan" value={totals?.revision ?? "…"} tone="red" />
        <StatCard label="Disetujui" value={totals?.approved ?? "…"} tone="emerald" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{data && `Wajib diuji: ${data.eligibility_rule.charAt(0).toLowerCase()}${data.eligibility_rule.slice(1)}`}</p>
        <select className={`${inputClass} sm:w-56`} value={periodId} onChange={(e) => setPeriodId(e.target.value)} aria-label="Periode">
          <option value="">Semua periode</option>
          {data?.filters.periods.map((p) => (
            <option key={p.id} value={p.id}>{p.period_name}</option>
          ))}
        </select>
      </div>

      {!data && !error && <Loader2 className="mx-auto my-16 h-5 w-5 animate-spin text-[#005baa]" />}

      {data && (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">Fungsi</th>
                <th className="px-5 py-3">Periode</th>
                <th className="px-5 py-3 text-right">Wajib diuji</th>
                <th className="px-5 py-3 text-right">Selesai</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Terakhir diperbarui</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    Belum ada risiko yang wajib diuji. Pastikan Excel periode ini sudah diunggah dan diaktifkan.
                  </td>
                </tr>
              )}
              {data.rows.map((r) => (
                <tr key={`${r.period_id}-${r.function_id ?? "x"}`}>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">{r.function_name}</td>
                  <td className="px-5 py-3.5 text-slate-700">{r.period_name}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">{r.total_eligible}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">{r.completed}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {STATUSES.filter((s) => r[s] > 0).map((s) => (
                        <TestingStatusBadge key={s} status={s} count={r[s]} />
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{r.last_updated ? formatDateWita(r.last_updated, true) : "-"}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button type="button" onClick={() => setSelected(r)} disabled={r.function_id === null} aria-label={`Buka pengujian ${r.function_name}`} className={secondaryButton}>
                      Buka <ChevronRight className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FunctionTestings({ row, onBack }: { row: TestingMonitoringRow; onBack: () => void }) {
  // Mulai dari semua status supaya risiko yang baru ditinjau tetap terlihat di daftar.
  const { can } = useSimanrisActor();
  const [status, setStatus] = useState<TestingStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<TestingListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);

  const filters = { period_id: row.period_id, function_id: row.function_id ?? "", status };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setList(await simanrisApi.getTestingList({ period_id: row.period_id, function_id: row.function_id ?? "", status, search: "", page, per_page: 20 }));
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat daftar pengujian."));
    } finally {
      setLoading(false);
    }
  }, [row, status, page]);

  useEffect(() => void load(), [load]);

  const download = async () => {
    setDownloading(true);
    try {
      await simanrisApi.downloadTestingExcel(filters);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengunduh Excel."));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className={secondaryButton}>
            <ArrowLeft className="h-4 w-4" /> Kembali
          </button>
          <p className="text-sm text-slate-600">
            <strong className="text-slate-900">{row.function_name}</strong>, {row.period_name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            className={`${inputClass} sm:w-52`}
            aria-label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as TestingStatus | "all");
              setPage(1);
            }}
          >
            <option value="all">Semua status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{TESTING_STATUS_LABELS[s]}</option>
            ))}
          </select>
          <button type="button" onClick={() => void download()} disabled={downloading} className={secondaryButton}>
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />} Unduh Excel
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
      {list && <TestingListTable records={list.records} loading={loading} review canReview={can("testing.review")} onSelectRisk={setOpenId} onPageChange={setPage} />}
      {openId !== null && <TestingDetailModal riskRecordId={openId} review onClose={() => setOpenId(null)} onSuccess={() => void load()} />}
    </div>
  );
}

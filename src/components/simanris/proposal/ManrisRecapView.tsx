"use client";

import { useEffect, useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import type { ManrisRecapData, PeriodItem } from "../types";
import { ManrisProposalView } from "./ManrisProposalView";
import { DocLink } from "./RiskProposalStages";
import { inputClass, secondaryButton } from "./shared";

/**
 * Rekap Manris (/simanris/usulan-manris): dihitung dari usulan risiko yang sudah diputuskan setelah rapat.
 * Laporan Usulan Manris lama tetap bisa dibaca di bagian riwayat.
 */
export function ManrisRecapView() {
  const { me } = useSimanrisActor();
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [periodId, setPeriodId] = useState<number | null>(null);
  const [data, setData] = useState<ManrisRecapData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  // Mode pengisian manual (konfigurasi server) masih memakai halaman lama.
  const manualEntry = Boolean(me?.permissions.includes("manris.create"));

  useEffect(() => {
    simanrisApi
      .getMasterOptions()
      .then((opts) => {
        setPeriods(opts.periods);
        setPeriodId(opts.periods[0]?.id ?? null);
      })
      .catch((err) => setError(extractApiErrorMessage(err, "Gagal memuat daftar periode.")));
  }, []);

  useEffect(() => {
    if (periodId === null) return;
    let alive = true;
    setData(null);
    setError(null);
    simanrisApi
      .getManrisRecap(periodId)
      .then((d) => alive && setData(d))
      .catch((err) => alive && setError(extractApiErrorMessage(err, "Gagal memuat rekap Manris.")));
    return () => {
      alive = false;
    };
  }, [periodId]);

  if (manualEntry) return <ManrisProposalView />;

  const download = async () => {
    if (periodId === null) return;
    setDownloading(true);
    setError(null);
    try {
      await simanrisApi.downloadManrisRecapExcel(periodId);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengunduh Excel."));
    } finally {
      setDownloading(false);
    }
  };

  const total = data?.functions.reduce((n, f) => n + f.approved.length, 0) ?? 0;
  const managed = data?.functions.reduce((n, f) => n + f.managed_count, 0) ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {data && (
            <>
              <strong className="text-slate-800">{total}</strong> risiko tingkat Balai (level {data.high_level_min} ke atas) dan{" "}
              <strong className="text-slate-800">{managed}</strong> dikelola fungsi.
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
        <select className={`${inputClass} sm:w-56`} aria-label="Periode" value={periodId ?? ""} onChange={(e) => setPeriodId(Number(e.target.value))}>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>{p.period_name}</option>
          ))}
        </select>
          <button type="button" onClick={() => void download()} disabled={downloading || !data} className={secondaryButton}>
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />} Unduh Excel
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
      {!data && !error && <Loader2 className="mx-auto my-16 h-5 w-5 animate-spin text-[#005baa]" />}

      {data && (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">Fungsi</th>
                <th className="px-5 py-3">Risiko tingkat Balai</th>
                <th className="px-5 py-3 text-right">Dikelola fungsi</th>
                <th className="px-5 py-3">Notulensi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {data.functions.map((f) => (
                <tr key={f.function_id}>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">{f.function_name}</td>
                  <td className="px-5 py-3.5 text-slate-700">
                    {f.approved.length === 0 ? (
                      <span className="text-slate-500">Belum ada</span>
                    ) : (
                      <ol className="space-y-2">
                        {f.approved.map((r) => (
                          <li key={r.id}>
                            {r.risk_description}
                            <span className="block text-xs tabular-nums text-slate-500">
                              Inheren {r.inherent_level}, residual {r.residual_level}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">{f.managed_count}</td>
                  <td className="px-5 py-3.5 text-xs">
                    <div className="flex flex-col gap-1">
                      {f.minutes_links.length === 0 && <span className="text-sm text-slate-500">Belum ada</span>}
                      {f.minutes_links.map((href, i) => (
                        <DocLink key={href} href={href}>{f.minutes_links.length > 1 ? `Notulensi ${i + 1}` : "Notulensi"}</DocLink>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div>
        <button type="button" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)} className="text-sm font-semibold text-[#005baa] hover:underline">
          {showHistory ? "Tutup riwayat laporan lama" : "Lihat riwayat laporan lama"}
        </button>
        {showHistory && (
          <div className="mt-4">
            <ManrisProposalView history />
          </div>
        )}
      </div>
    </div>
  );
}

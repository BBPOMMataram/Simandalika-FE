"use client";

import type { ReactNode } from "react";
import { Icon } from "@iconify/react";

/** Satu bulan satu IKU dari GET /api/nko (ApiTuNkoController::index). */
export interface NkoMonthCell {
  month: number;
  month_name?: string;
  target: string | number | null;
  realisasi: string | number | null;
  capaian: number | null;
  capaian_dinormalisasi: number | null;
  kategori_iku?: string | null;
  is_active: boolean;
}

/** Satu IKU (= IKSK) lengkap 12 bulan dari GET /api/nko. */
export interface NkoIkuYear {
  iku_no: number;
  iku_name: string;
  ss_no: number;
  ss_name: string;
  is_annual_target: boolean;
  /** PHP mengirim objek berkunci nomor bulan (1–12), bisa juga array. */
  months: Record<string, NkoMonthCell> | NkoMonthCell[];
}

interface Props {
  year: number;
  /** Nama bulan Januari–Desember, urutan = nomor bulan. */
  monthNames: string[];
  iku: NkoIkuYear | null;
  loading: boolean;
  error: string | null;
  /** Bulan periode yang sedang dipilih di dashboard, ditandai di tabel. */
  activeMonth: string;
  renderCapaian: (value: string) => ReactNode;
  renderKategori: (value: string) => ReactNode;
}

/** Pembulatan 2 desimal seperti number_format PHP (setengah menjauhi nol). */
function format2(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number.parseFloat(String(value));
  if (!Number.isFinite(n)) return null;
  const rounded = (Math.sign(n) * Math.round(Math.abs(n) * 100 + 1e-9)) / 100;
  return rounded.toFixed(2);
}

/**
 * Sel bulanan diformat sama dengan getDashboardSummary (tabel Kerangka Kerja Logis per bulan):
 * hanya bulan aktif bertarget yang diisi; selain itu "-" (termasuk target tahunan yang belum jatuh tempo).
 */
function formatCell(cell: NkoMonthCell | undefined) {
  const empty = { target: "-", realisasi: "-", capaian: "-", normalisasi: "-" };
  if (!cell || !cell.is_active || cell.target === null || cell.target === "") return empty;
  const capaian = format2(cell.capaian);
  const normalisasi = format2(cell.capaian_dinormalisasi);
  return {
    target: format2(cell.target) ?? "-",
    realisasi: format2(cell.realisasi) ?? "0.00",
    capaian: capaian !== null ? `${capaian}%` : "-",
    normalisasi: normalisasi !== null ? `${normalisasi}%` : "-",
  };
}

function monthCells(iku: NkoIkuYear): Map<number, NkoMonthCell> {
  const list = Array.isArray(iku.months) ? iku.months : Object.values(iku.months || {});
  return new Map(list.map((c) => [Number(c.month), c]));
}

/** Tabel 12 bulan untuk satu IKSK (filter IKSK di Kerangka Kerja Logis). Hanya tampilan. */
export default function KerangkaKerjaLogisIkskTable({
  year,
  monthNames,
  iku,
  loading,
  error,
  activeMonth,
  renderCapaian,
  renderKategori,
}: Props) {
  if (loading) {
    return (
      <div className="py-12 text-center text-xs text-slate-400">
        <Icon icon="solar:refresh-circle-bold" className="mx-auto mb-2 text-2xl animate-spin text-cyan-600" />
        Memuat data 12 bulan...
      </div>
    );
  }
  if (error) {
    return <div className="py-8 text-center text-xs text-rose-600">{error}</div>;
  }
  if (!iku) {
    return (
      <div className="py-8 text-center text-xs text-slate-400">
        Data 12 bulan untuk IKSK ini belum tersedia di tahun {year}.
      </div>
    );
  }

  const cells = monthCells(iku);
  const activeLower = activeMonth.toLowerCase();

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[#1a2b49] text-white font-bold tracking-wider">
            <th className="w-40 py-3.5 px-4 border-r border-white/10">BULAN</th>
            <th className="w-28 py-3.5 px-3 text-center border-r border-white/10">TARGET</th>
            <th className="w-28 py-3.5 px-3 text-center border-r border-white/10">REALISASI</th>
            <th className="w-32 py-3.5 px-3 text-center border-r border-white/10">CAPAIAN</th>
            <th className="w-36 py-3.5 px-3 text-center">
              CAPAIAN DINORMALISASI
              <span className="block text-[10px] text-cyan-300 font-normal">A (Maks 110%)</span>
            </th>
            <th className="w-36 py-3.5 px-3 text-center border-l border-white/10">
              KATEGORI
              <span className="block text-[10px] text-cyan-300 font-normal">Indikator Kinerja</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {monthNames.map((name, idx) => {
            const v = formatCell(cells.get(idx + 1));
            const isActive = name.toLowerCase() === activeLower;
            return (
              <tr
                key={name}
                aria-current={isActive ? "true" : undefined}
                className={`transition-colors hover:bg-slate-50/80 ${
                  isActive ? "bg-cyan-50/70" : idx % 2 === 1 ? "bg-slate-50/30" : "bg-white"
                }`}
              >
                <td className="py-3 px-4 font-semibold text-slate-700 border-r border-slate-100 whitespace-nowrap">
                  {name} {year}
                  {isActive && (
                    <span className="ml-2 inline-flex items-center rounded bg-cyan-100 px-1.5 py-0.5 text-[10px] font-bold text-cyan-800">
                      Periode dipilih
                    </span>
                  )}
                </td>
                <td className="py-3 px-3 text-center font-semibold text-slate-700 border-r border-slate-100 whitespace-nowrap">
                  {v.target}
                </td>
                <td className="py-3 px-3 text-center font-semibold text-slate-700 border-r border-slate-100 whitespace-nowrap">
                  {v.realisasi}
                </td>
                <td className="py-3 px-3 text-center border-r border-slate-100 whitespace-nowrap">
                  {renderCapaian(v.capaian)}
                </td>
                <td className="py-3 px-3 text-center whitespace-nowrap border-r border-slate-100">
                  {renderCapaian(v.normalisasi)}
                </td>
                <td className="py-3 px-3 text-center whitespace-nowrap">{renderKategori(v.capaian)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

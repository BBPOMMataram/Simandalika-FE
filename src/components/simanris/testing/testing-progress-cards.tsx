"use client";

import type { TestingSummaryData } from "../types";
import { StatCard } from "../proposal/shared";

interface TestingProgressCardsProps {
  summary: TestingSummaryData;
  loading?: boolean;
}

export function TestingProgressCards({ summary, loading = false }: TestingProgressCardsProps) {
  const { total_eligible, not_started, revision, completed, completion_percentage } = summary;
  const show = (value: number) => (loading ? "..." : value);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Wajib diuji" value={show(total_eligible)} tone="slate" />
        <StatCard label="Belum diisi" value={show(not_started)} tone="slate" />
        <StatCard label="Perlu perbaikan" value={show(revision)} tone="red" />
        <StatCard label="Selesai" value={show(completed)} tone="emerald" />
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-slate-600">
            {completed} dari {total_eligible} pengujian selesai
          </span>
          <span className="font-bold tabular-nums text-[#004281]">
            {loading ? "..." : `${completion_percentage.toFixed(1)}%`}
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#005baa] transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, completion_percentage))}%` }}
          />
        </div>
      </div>
    </div>
  );
}

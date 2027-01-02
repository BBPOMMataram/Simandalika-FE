"use client";

import type { ReactNode } from "react";
import type { ClipboardCheck } from "lucide-react";
import type { SurveyCampaignSummary } from "../types";
import { SurveyStatusBadge } from "./SurveyManagePanel";

/** Pilihan kampanye survei, dipakai di menu Survei MR dan Laporan Survei. */
export function CampaignPicker({
  campaigns,
  selected,
  onSelect,
  emptyText,
  children,
}: {
  campaigns: SurveyCampaignSummary[];
  selected: SurveyCampaignSummary | null;
  onSelect: (id: number) => void;
  emptyText: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <label htmlFor="kampanye-survei" className="text-xs font-semibold text-slate-500">
        Kampanye survei
      </label>
      {campaigns.length > 0 ? (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <select
            id="kampanye-survei"
            value={selected?.id ?? ""}
            onChange={(e) => onSelect(Number(e.target.value))}
            className="max-w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-[#005baa] focus:outline-none"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          {selected && <SurveyStatusBadge status={selected.status} />}
          {children}
        </div>
      ) : (
        <p className="mt-1 text-sm text-slate-600">{emptyText}</p>
      )}
    </div>
  );
}

export interface SurveyTab<K extends string> {
  key: K;
  label: string;
  icon: typeof ClipboardCheck;
  show: boolean;
}

export function SurveyTabs<K extends string>({ tabs, active, onSelect }: { tabs: SurveyTab<K>[]; active: K; onSelect: (key: K) => void }) {
  return (
    <nav className="flex flex-wrap gap-1.5 border-b border-slate-200" aria-label="Bagian halaman">
      {tabs
        .filter((t) => t.show)
        .map((t) => (
          <button
            key={t.key}
            type="button"
            aria-current={active === t.key ? "true" : undefined}
            onClick={() => t.key !== active && onSelect(t.key)}
            className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold ${
              active === t.key ? "border-[#005baa] text-[#004281]" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
    </nav>
  );
}

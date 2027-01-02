"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, Download, Filter, Info, Loader2, Lock } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import type { SurveyCampaignSummary, SurveyCountItem, SurveyResultsData } from "../types";

/** Bagian yang bisa dibuka-tutup; `hint` memberi inti isinya tanpa harus dibuka. */
function ResultSection({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-slate-900">{title}</span>
          <span className="block text-xs text-slate-500">{hint}</span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-slate-100 p-4">{children}</div>
    </details>
  );
}

/** Jawaban terbanyak, mis. "Terbanyak: Infokom (35.00%)". */
function topHint(items: SurveyCountItem[]): string {
  const max = Math.max(0, ...items.map((i) => i.count));
  const top = items.filter((i) => i.count === max);
  if (max === 0) return "Belum ada jawaban";
  return `Terbanyak: ${top.map((i) => i.label).join(", ")} (${top[0].percentage.toFixed(2)}%)`;
}

/** Batang horizontal sederhana: label, persentase, jumlah. `valueText` mengganti teks nilainya. */
export function StatBars({ items, accent = "#005baa" }: { items: (SurveyCountItem & { valueText?: string })[]; accent?: string }) {
  return (
    <ul className="space-y-2">
      {items.map((it) => (
        <li key={it.label}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="text-slate-700">{it.label}</span>
            <span className="shrink-0 font-semibold text-slate-900">
              {it.valueText ?? (
                <>
                  {it.percentage.toFixed(2)}% <span className="font-normal text-slate-500">({it.count})</span>
                </>
              )}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full" style={{ width: `${Math.min(100, it.percentage)}%`, backgroundColor: accent }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SurveyFilters({
  functionOptions,
  tenureOptions,
  value,
  onChange,
}: {
  functionOptions: string[];
  tenureOptions: string[];
  value: { function_label?: string; tenure_category?: string };
  onChange: (v: { function_label?: string; tenure_category?: string }) => void;
}) {
  const cls = "rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#005baa] focus:outline-none";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Filter className="h-3.5 w-3.5 text-slate-500" />
      <select
        value={value.function_label ?? ""}
        onChange={(e) => onChange({ ...value, function_label: e.target.value || undefined })}
        className={cls}
      >
        <option value="">Semua fungsi</option>
        {functionOptions.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <select
        value={value.tenure_category ?? ""}
        onChange={(e) => onChange({ ...value, tenure_category: e.target.value || undefined })}
        className={cls}
      >
        <option value="">Semua masa kerja</option>
        {tenureOptions.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

export function SuppressedNotice({ message }: { message?: string }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <Lock className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message || "Data belum ditampilkan untuk menjaga kerahasiaan responden."}</span>
    </div>
  );
}

export function SurveyResultsPanel({
  campaign,
  functionOptions,
  tenureOptions,
}: {
  campaign: SurveyCampaignSummary;
  functionOptions: string[];
  tenureOptions: string[];
}) {
  const [filters, setFilters] = useState<{ function_label?: string; tenure_category?: string }>({});
  const [data, setData] = useState<SurveyResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    simanrisApi
      .getSurveyResults(campaign.id, filters)
      .then((d) => active && setData(d))
      .catch((err) => active && setError(extractApiErrorMessage(err, "Gagal memuat hasil survei.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [campaign.id, filters]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await simanrisApi.downloadSurveyExcel(campaign.id, campaign.year);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengunduh Excel hasil survei."));
    } finally {
      setExporting(false);
    }
  };

  const questions = (data?.questions ?? []).filter((q) => q.type !== "textarea");
  const suggestions = data?.suggestions ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SurveyFilters functionOptions={functionOptions} tenureOptions={tenureOptions} value={filters} onChange={setFilters} />
        <button
          type="button"
          disabled={exporting || !data || data.suppressed}
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
          Unduh Excel
        </button>
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-[#005baa]" /> Menghitung hasil...
        </div>
      )}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {!loading && data && (
        <>
          <dl className="flex flex-wrap gap-x-10 gap-y-3 rounded-2xl bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
            {[
              { label: "Responden", value: String(data.total_responses) },
              ...(data.likert
                ? [
                    { label: "Rata-rata skor (skala 1–5)", value: data.likert.overall_mean.toFixed(2) },
                    { label: "Indeks pemahaman", value: `${data.likert.index_percentage.toFixed(2)}%` },
                  ]
                : []),
            ].map((s) => (
              <div key={s.label}>
                <dt className="text-xs font-semibold text-slate-500">{s.label}</dt>
                <dd className="text-2xl font-bold text-[#004281]">{s.value}</dd>
              </div>
            ))}
          </dl>

          {data.suppressed ? (
            <SuppressedNotice message={data.message} />
          ) : (
            <>
              {(data.aspects?.length ?? 0) > 0 && (
                <section>
                  <h3 className="mb-2 text-sm font-bold text-slate-900">Hasil 5 aspek utama</h3>
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {data.aspects!.map((a) => (
                      <div key={a.key} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                        <p className="mb-3 text-xs text-slate-500">
                          Soal no. {a.question_number} · {a.answered} jawaban
                        </p>
                        <StatBars items={a.buckets} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {data.likert && (
                <section className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Rata-rata per bagian (skala 1–5)</p>
                  <StatBars
                    items={data.likert.sections.map((s) => ({
                      label: `${s.code}. ${s.title}`,
                      count: 0,
                      percentage: (s.mean / 5) * 100,
                      valueText: s.mean.toFixed(2),
                    }))}
                  />
                </section>
              )}

              <h3 className="pt-1 text-sm font-bold text-slate-900">Rincian</h3>

              {data.kendala && (
                <ResultSection title={`Kendala utama (soal no. ${data.kendala.question_number})`} hint={topHint(data.kendala.options)}>
                  <StatBars items={data.kendala.options} accent="#d97706" />
                  {data.kendala.other_texts.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-slate-700">Kendala lainnya:</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-slate-600">
                        {data.kendala.other_texts.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </ResultSection>
              )}

              <ResultSection title="Profil responden" hint="Jumlah responden per fungsi dan masa kerja">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <p className="mb-3 text-sm font-semibold text-slate-900">Per fungsi</p>
                    <StatBars items={data.respondents_by_function ?? []} accent="#004281" />
                  </div>
                  <div>
                    <p className="mb-3 text-sm font-semibold text-slate-900">Per masa kerja</p>
                    <StatBars items={data.respondents_by_tenure ?? []} accent="#004281" />
                  </div>
                </div>
              </ResultSection>

              <ResultSection title="Jawaban tiap pertanyaan" hint={`${questions.length} pertanyaan, klik salah satu untuk melihat sebarannya`}>
                <div className="-my-2 divide-y divide-slate-100">
                  {questions.map((q) => (
                    <details key={q.id} className="py-2">
                      <summary className="cursor-pointer text-sm font-medium text-slate-900">
                        {q.number}. {q.text}
                        <span className="ml-1 text-xs font-normal text-slate-500">
                          ({q.answered} jawaban{q.mean !== null ? `, rata-rata ${q.mean.toFixed(2)}` : ""})
                        </span>
                      </summary>
                      <div className="mt-3 pb-2">
                        <StatBars items={q.options} />
                      </div>
                    </details>
                  ))}
                </div>
              </ResultSection>

              <ResultSection title="Masukan dan saran pegawai" hint={suggestions.length > 0 ? `${suggestions.length} saran` : "Belum ada saran"}>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Info className="h-3 w-3" /> Ditampilkan tanpa nama; fungsi dari kelompok kecil disamarkan.
                </p>
                <ul className="mt-3 space-y-2">
                  {suggestions.map((s, i) => (
                    <li key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">
                      <span className="mr-2 inline-flex rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                        {s.function_label}
                      </span>
                      {s.text}
                    </li>
                  ))}
                </ul>
              </ResultSection>
            </>
          )}
        </>
      )}
    </div>
  );
}

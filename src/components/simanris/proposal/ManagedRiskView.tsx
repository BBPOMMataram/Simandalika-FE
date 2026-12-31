"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, ListChecks, Loader2, Search } from "lucide-react";
import { notifyTasksChanged } from "../layout/TaskReminder";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { useConfirm } from "../shared/ConfirmDialog";
import { useToast } from "../shared/Toast";
import { useUnsavedChanges } from "../shared/useUnsavedChanges";
import type { PeriodItem, RiskFunctionItem, RiskProposalFilters, RiskProposalItem, RiskProposalListData } from "../types";
import { DocLink, LevelChip } from "./RiskProposalStages";
import { FieldError, Modal, Pagination, extractFieldErrors, formatDateWita, inputClass, primaryButton, secondaryButton } from "./shared";

/**
 * Menu Risiko Fungsi (/simanris/risiko-fungsi): hasil rapat dengan level di bawah batas, yang dikelola fungsi.
 * PIC Fungsi mengisi upaya, target waktu, dan harapan untuk fungsinya; peran lain hanya melihat.
 */
export function ManagedRiskView() {
  const { can } = useSimanrisActor();
  const toast = useToast();
  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [functions, setFunctions] = useState<RiskFunctionItem[]>([]);
  const [filters, setFilters] = useState<RiskProposalFilters>({ status: "managed", sort: "target_date", page: 1, per_page: 20 });
  const [searchInput, setSearchInput] = useState("");
  const [data, setData] = useState<RiskProposalListData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [target, setTarget] = useState<RiskProposalItem | null>(null);

  useEffect(() => {
    simanrisApi
      .getMasterOptions()
      .then((opts) => {
        setPeriods(opts.periods);
        setFunctions(opts.functions);
      })
      .catch((err) => setError(extractApiErrorMessage(err, "Gagal memuat pilihan periode dan fungsi.")));
  }, []);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await simanrisApi.listRiskProposals(filters));
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat risiko fungsi."));
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      const search = searchInput.trim() || undefined;
      setFilters((f) => (f.search === search ? f : { ...f, search, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const setFilter = (patch: Partial<RiskProposalFilters>) => setFilters((f) => ({ ...f, ...patch, page: 1 }));

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      await simanrisApi.downloadRiskProposalsExcel(filters);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengunduh Excel."));
    } finally {
      setExporting(false);
    }
  };

  const filtered = Boolean(filters.period_id || filters.function_id || filters.plan || filters.search);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {data && (
            <>
              <strong className="text-slate-800">{data.summary.by_status.managed ?? 0}</strong> risiko dikelola fungsi, {data.summary.plan_missing} belum ada rencananya.
            </>
          )}
        </p>
        {can("proposal.export") && (
          <button type="button" onClick={() => void handleExport()} disabled={exporting} className={secondaryButton}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Unduh Excel
          </button>
        )}
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <section className="grid gap-3 rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)] sm:grid-cols-2 lg:grid-cols-4">
        <select value={filters.plan ?? ""} onChange={(e) => setFilter({ plan: e.target.value as RiskProposalFilters["plan"] })} className={inputClass} aria-label="Rencana">
          <option value="">Semua rencana</option>
          <option value="missing">Belum diisi</option>
          <option value="filled">Sudah diisi</option>
        </select>
        <select value={filters.period_id ?? ""} onChange={(e) => setFilter({ period_id: e.target.value ? Number(e.target.value) : "" })} className={inputClass} aria-label="Periode">
          <option value="">Semua periode</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>{p.period_name}</option>
          ))}
        </select>
        <select value={filters.function_id ?? ""} onChange={(e) => setFilter({ function_id: e.target.value ? Number(e.target.value) : "" })} className={inputClass} aria-label="Fungsi">
          <option value="">Semua fungsi</option>
          {functions.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Cari risiko" aria-label="Cari risiko" className={`${inputClass} pl-9`} />
        </label>
      </section>

      <section className="space-y-3">
        {!data && !error && <Loader2 className="mx-auto my-12 h-5 w-5 animate-spin text-[#005baa]" />}
        {data?.items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <ListChecks className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">{filtered ? "Tidak ada risiko untuk filter ini" : "Belum ada risiko yang dikelola fungsi"}</p>
            {!filtered && <p className="mt-1 text-xs text-slate-500">Risiko masuk ke sini setelah hasil rapatnya diisi dan levelnya di bawah batas risiko tinggi.</p>}
          </div>
        )}
        {data?.items.map((item) => <ManagedRiskCard key={item.id} item={item} onFill={() => setTarget(item)} />)}
        {data && <Pagination pagination={data.pagination} onPage={(page) => setFilters((f) => ({ ...f, page }))} />}
      </section>

      {target && (
        <PlanModal
          target={target}
          onClose={() => setTarget(null)}
          onSaved={(message) => {
            toast.success(message);
            notifyTasksChanged();
            setTarget(null);
            void load();
          }}
        />
      )}
    </div>
  );
}

/** Selisih hari dari hari ini (WITA) ke tanggal target. */
function daysUntil(date: string): number {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Makassar" });
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}

function TargetDate({ date }: { date: string }) {
  const days = daysUntil(date);
  return (
    <>
      {formatDateWita(date)}
      <span className={`block text-xs ${days < 0 ? "font-semibold text-amber-800" : "text-slate-500"}`}>
        {days < 0 ? `Lewat ${-days} hari` : days === 0 ? "Hari ini" : `${days} hari lagi`}
      </span>
    </>
  );
}

function ManagedRiskCard({ item, onFill }: { item: RiskProposalItem; onFill: () => void }) {
  const cause = item.draft_cause ?? item.cause_or_reason;
  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2.5 py-0.5 font-semibold ${item.has_plan ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
            {item.has_plan ? "Rencana sudah diisi" : "Rencana belum diisi"}
          </span>
          <span className="font-semibold text-slate-600">{item.function_name}</span>
          <span className="text-slate-500">{item.period_name}</span>
        </div>
        {item.can_fill_plan && (
          <button type="button" onClick={onFill} className={item.has_plan ? secondaryButton : primaryButton}>
            {item.has_plan ? "Ubah Rencana" : "Isi Rencana"}
          </button>
        )}
      </div>

      <p className="mt-3 whitespace-pre-line text-sm font-semibold text-slate-900">{item.draft_risk_description ?? item.risk_description}</p>
      <p className="mt-1 whitespace-pre-line text-sm text-slate-600">Penyebab: {cause}</p>
      {item.inherent_level !== null && item.residual_level !== null && (
        <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
          <LevelChip label="Inheren" level={item.inherent_level} min={item.high_level_min} />
          <LevelChip label="Residual" level={item.residual_level} min={item.high_level_min} />
        </div>
      )}

      {item.has_plan && (
        <dl className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-800 md:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold text-slate-500">Upaya</dt>
            <dd className="mt-0.5 whitespace-pre-line">{item.treatment}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-500">Target waktu</dt>
            <dd className="mt-0.5">{item.target_date && <TargetDate date={item.target_date} />}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-500">Harapan</dt>
            <dd className="mt-0.5 whitespace-pre-line">{item.expectation}</dd>
          </div>
        </dl>
      )}

      <div className="mt-3 flex flex-wrap gap-4 text-xs empty:hidden">
        <DocLink href={item.minutes_link}>Notulensi</DocLink>
        <DocLink href={item.final_supporting_link}>Data dukung setelah rapat</DocLink>
      </div>
    </article>
  );
}

function PlanModal({ target, onClose, onSaved }: { target: RiskProposalItem; onClose: () => void; onSaved: (message: string) => void }) {
  const confirmAction = useConfirm();
  const [treatment, setTreatment] = useState(target.treatment ?? "");
  const [targetDate, setTargetDate] = useState(target.target_date ?? "");
  const [expectation, setExpectation] = useState(target.expectation ?? "");
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const { confirmLeave } = useUnsavedChanges(dirty);
  const requestClose = async () => {
    if (await confirmLeave()) onClose();
  };

  const submit = async () => {
    setErrors({});
    setError(null);
    let message = "";
    try {
      const ok = await confirmAction({
        action: target.has_plan ? "update" : "create",
        entity: "rencana risiko",
        details: [
          { label: "Fungsi", value: target.function_name ?? "-" },
          { label: "Target waktu", value: formatDateWita(targetDate) },
        ],
        onConfirm: async () => {
          message = (await simanrisApi.saveRiskProposalPlan(target.id, { treatment, target_date: targetDate, expectation })).message;
        },
      });
      if (ok) onSaved(message);
    } catch (err) {
      setErrors(extractFieldErrors(err));
      setError(extractApiErrorMessage(err, "Gagal menyimpan. Isian Anda masih ada, silakan coba lagi."));
    }
  };

  const labelClass = "block text-sm font-semibold text-slate-700";
  const fieldClass = `mt-1 font-normal ${inputClass}`;

  return (
    <Modal
      title={target.has_plan ? "Ubah Rencana" : "Isi Rencana"}
      subtitle={target.draft_risk_description ?? target.risk_description}
      onClose={() => void requestClose()}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => void requestClose()}>Batal</button>
          <button type="button" className={primaryButton} disabled={!treatment.trim() || !targetDate || !expectation.trim()} onClick={() => void submit()}>
            Simpan Rencana
          </button>
        </>
      }
    >
      <div className="space-y-4" onChange={() => setDirty(true)}>
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
        <label className={labelClass}>
          Upaya
          <textarea rows={3} maxLength={5000} value={treatment} onChange={(e) => setTreatment(e.target.value)} placeholder="Apa yang akan dilakukan fungsi untuk menangani risiko ini?" className={fieldClass} />
          <FieldError message={errors.treatment} />
        </label>
        <label className={labelClass}>
          Target waktu penyelesaian
          <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={fieldClass} />
          <FieldError message={errors.target_date} />
        </label>
        <label className={labelClass}>
          Harapan
          <textarea rows={3} maxLength={5000} value={expectation} onChange={(e) => setExpectation(e.target.value)} placeholder="Hasil apa yang diharapkan setelah upaya ini selesai?" className={fieldClass} />
          <FieldError message={errors.expectation} />
        </label>
      </div>
    </Modal>
  );
}

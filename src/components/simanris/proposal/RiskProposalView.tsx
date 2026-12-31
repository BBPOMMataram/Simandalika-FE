"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Info, Loader2, Plus, Search, ShieldAlert, Trash2 } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { notifyTasksChanged } from "../layout/TaskReminder";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { SubmissionWindowBanner } from "./SubmissionWindowBanner";
import { PeriodButtons } from "./OpenPeriodModal";
import { useConfirm, type ConfirmOptions } from "../shared/ConfirmDialog";
import { DecisionModal, ForwardModal, RiskProposalCard, StatusModal } from "./RiskProposalStages";
import { useToast } from "../shared/Toast";
import { useUnsavedChanges } from "../shared/useUnsavedChanges";
import {
  RISK_PROPOSAL_STATUS_LABELS,
  RISK_SOURCES,
  type PeriodItem,
  type ReferenceRiskData,
  type ReferenceRiskItem,
  type RiskCategoryItem,
  type RiskFunctionItem,
  type RiskProposalFilters,
  type RiskProposalItem,
  type RiskProposalListData,
  type RiskProposalStatus,
  type RiskProposalType,
} from "../types";
import {
  FieldError,
  Modal,
  Pagination,
  extractFieldErrors,
  inputClass,
  primaryButton,
  secondaryButton,
} from "./shared";

/**
 * Menu Usulan Risiko (/simanris/usulan-risiko).
 * Pegawai & Katim mengajukan; PIC Fungsi menyusun draf dan mengisi hasil rapat; semua Katim fungsi menyetujui;
 * PIC Balai mengompilasi (unduh Excel) dan dapat mengubah status. Tombol mengikuti izin can_* dari backend, yang memeriksanya lagi (403/409).
 */
export function RiskProposalView() {
  const { me, can } = useSimanrisActor();
  // Dinaikkan setiap PIC mengubah jadwal agar banner jadwal ikut diperbarui.
  const [scheduleVersion, setScheduleVersion] = useState(0);
  const canCreate = can("proposal.create");
  const canExport = can("proposal.export");

  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [functions, setFunctions] = useState<RiskFunctionItem[]>([]);
  const [categories, setCategories] = useState<RiskCategoryItem[]>([]);
  const [filters, setFilters] = useState<RiskProposalFilters>({ page: 1, per_page: 20 });
  const [searchInput, setSearchInput] = useState("");
  const [data, setData] = useState<RiskProposalListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const confirmAction = useConfirm();
  const [exporting, setExporting] = useState(false);

  const [formTarget, setFormTarget] = useState<RiskProposalItem | "new" | null>(null);
  const [stage, setStage] = useState<{ type: "forward" | "decide" | "status"; item: RiskProposalItem } | null>(null);

  /** Muat ulang daftar periode setelah periode baru dibuka, lalu langsung tampilkan periode itu. */
  const handlePeriodSaved = async (message: string, period?: PeriodItem) => {
    toast.success(message);
    setScheduleVersion((v) => v + 1);
    if (!period) return;
    try {
      setPeriods((await simanrisApi.getMasterOptions()).periods);
    } catch {
      setPeriods((prev) => [period, ...prev]);
    }
    setFilter({ period_id: period.id });
  };

  useEffect(() => {
    simanrisApi
      .getMasterOptions()
      .then((opts) => {
        setPeriods(opts.periods);
        setFunctions(opts.functions);
        setCategories(opts.categories);
        setFilters((f) => ({ ...f, period_id: f.period_id ?? opts.periods[0]?.id ?? "" }));
      })
      .catch((err) => setError(extractApiErrorMessage(err, "Gagal memuat data periode dan fungsi.")));
  }, []);

  const load = useCallback(async () => {
    if (filters.period_id === undefined) return;
    setLoading(true);
    setError(null);
    try {
      setData(await simanrisApi.listRiskProposals(filters));
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat daftar usulan risiko."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  // Pencarian ditunda sedikit agar tidak memanggil API setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.search === (searchInput.trim() || undefined) ? f : { ...f, search: searchInput.trim() || undefined, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const setFilter = (patch: Partial<RiskProposalFilters>) => setFilters((f) => ({ ...f, ...patch, page: 1 }));

  const handleExport = async () => {
    setExporting(true);
    try {
      await simanrisApi.downloadRiskProposalsExcel(filters);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengekspor usulan risiko."));
    } finally {
      setExporting(false);
    }
  };

  const afterChange = (message: string) => {
    toast.success(message);
    notifyTasksChanged();
    setFormTarget(null);
    setStage(null);
    void load();
  };

  const handleDelete = async (item: RiskProposalItem) => {
    setError(null);
    try {
      const ok = await confirmAction({
        action: "delete",
        entity: "usulan risiko",
        message: (
        <>
          &ldquo;{item.risk_description}&rdquo; akan dihapus dan tidak tampil lagi di daftar.
        </>
        ),
        onConfirm: () => simanrisApi.deleteRiskProposal(item.id),
      });
      if (ok) afterChange("Usulan risiko dihapus.");
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal menghapus usulan risiko."));
    }
  };

  /** Aksi yang cukup dikonfirmasi (dengan atau tanpa alasan), lalu daftar dimuat ulang. */
  const runAction = async (item: RiskProposalItem, options: Omit<ConfirmOptions, "onConfirm">, call: (reason: string) => Promise<{ message: string }>) => {
    setError(null);
    let message = "";
    try {
      const ok = await confirmAction({
        ...options,
        onConfirm: async (reason) => {
          message = (await call(reason)).message;
        },
      });
      if (ok) afterChange(message);
    } catch (err) {
      await load();
      setError(extractApiErrorMessage(err, "Aksi gagal diproses. Silakan coba lagi."));
    }
  };

  const approve = (item: RiskProposalItem) =>
    runAction(
      item,
      {
        action: "status",
        title: "Setujui draf ini?",
        message: "Nama dan waktu persetujuan Anda tercatat. Usulan lanjut setelah semua Katim di fungsi ini setuju.",
        confirmLabel: "Ya, setujui",
      },
      () => simanrisApi.approveRiskProposal(item.id),
    );

  const requestRevision = (item: RiskProposalItem) =>
    runAction(
      item,
      {
        action: "danger",
        title: "Minta perbaikan draf?",
        message: "Draf kembali ke PIC Fungsi. Setelah diperbaiki, semua Katim menyetujui ulang.",
        confirmLabel: "Ya, minta perbaikan",
        reason: { label: "Apa yang perlu diperbaiki?", required: true },
      },
      (reason) => simanrisApi.riskProposalWithReason(item.id, "request-revision", reason),
    );

  const reject = (item: RiskProposalItem) =>
    runAction(
      item,
      {
        action: "danger",
        title: "Tolak usulan ini?",
        message: "Dipakai bila usulan tidak sesuai juknis. Pengusul melihat alasannya, lalu bisa memperbaiki dan mengirim ulang atau menghapusnya.",
        confirmLabel: "Ya, tolak",
        reason: { label: "Alasan penolakan", required: true },
      },
      (reason) => simanrisApi.riskProposalWithReason(item.id, "reject", reason),
    );

  const summary = data?.summary;

  return (
    <div className="space-y-5">
      <SubmissionWindowBanner key={scheduleVersion} type="risk_proposal" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {summary && (
            <>
              <strong className="text-slate-800">{summary.total}</strong> usulan pada periode ini, {summary.by_status.submitted ?? 0} menunggu PIC Fungsi, {summary.mine} usulan Anda.
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {can("period.manage") && (
            <PeriodButtons
              periods={periods}
              periodId={typeof filters.period_id === "number" ? filters.period_id : null}
              onSaved={(message, created) => void handlePeriodSaved(message, created)}
              onScheduleChanged={() => setScheduleVersion((v) => v + 1)}
            />
          )}
          {canExport && (
            <button type="button" onClick={() => void handleExport()} disabled={exporting} className={secondaryButton}>
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Unduh Excel
            </button>
          )}
          {canCreate && (
            <button type="button" onClick={() => setFormTarget("new")} className={primaryButton}>
              <Plus className="h-4 w-4" />
              Ajukan Usulan Risiko
            </button>
          )}
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={filters.period_id ?? ""}
            onChange={(e) => setFilter({ period_id: e.target.value ? Number(e.target.value) : "" })}
            className={inputClass}
            aria-label="Periode"
          >
            <option value="">Semua periode</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.period_name}
              </option>
            ))}
          </select>
          <select
            value={filters.function_id ?? ""}
            onChange={(e) => setFilter({ function_id: e.target.value ? Number(e.target.value) : "" })}
            className={inputClass}
            aria-label="Fungsi"
          >
            <option value="">Semua fungsi</option>
            {functions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <select
            value={filters.status ?? ""}
            onChange={(e) => setFilter({ status: (e.target.value || "") as RiskProposalStatus | "" })}
            className={inputClass}
            aria-label="Status"
          >
            <option value="">Semua status</option>
            {Object.entries(RISK_PROPOSAL_STATUS_LABELS).map(([s, label]) => (
              <option key={s} value={s}>
                {label}
              </option>
            ))}
          </select>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari risiko / pengusul"
              className={`${inputClass} pl-9`}
            />
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(filters.mine_only)}
              onChange={(e) => setFilter({ mine_only: e.target.checked })}
              className="accent-[#005baa]"
            />
            Hanya usulan saya
          </label>
        </div>
      </section>

      <section className="space-y-3">
        {loading && !data ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#005baa]" /> Memuat usulan risiko...
          </div>
        ) : data && data.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">Belum ada usulan risiko</p>
            <p className="mt-1 text-xs text-slate-500">
              {canCreate ? "Jadilah yang pertama mengusulkan risiko untuk periode ini." : "Usulan dari pegawai akan tampil di sini."}
            </p>
          </div>
        ) : (
          data?.items.map((item) => (
            <RiskProposalCard
              key={item.id}
              item={item}
              actions={
                <>
                  {item.can_approve && (
                    <button type="button" onClick={() => void requestRevision(item)} className={secondaryButton}>
                      Minta Perbaikan
                    </button>
                  )}
                  {item.can_approve && (
                    <button type="button" onClick={() => void approve(item)} className={primaryButton}>
                      Setujui
                    </button>
                  )}
                  {item.can_reject && (
                    <button type="button" onClick={() => void reject(item)} className={secondaryButton}>
                      Tolak
                    </button>
                  )}
                  {item.can_forward && (
                    <button type="button" onClick={() => setStage({ type: "forward", item })} className={primaryButton}>
                      {item.status === "revision" ? "Perbaiki Draf" : "Susun Draf"}
                    </button>
                  )}
                  {item.can_decide && (
                    <button type="button" onClick={() => setStage({ type: "decide", item })} className={primaryButton}>
                      Isi Hasil Rapat
                    </button>
                  )}
                  {item.status_options.length > 0 && (
                    <button type="button" onClick={() => setStage({ type: "status", item })} className={secondaryButton}>
                      Ubah Status
                    </button>
                  )}
                  {item.can_edit && (
                    <button type="button" onClick={() => setFormTarget(item)} className={secondaryButton}>
                      {item.status === "rejected" ? "Perbaiki & Kirim Ulang" : "Ubah"}
                    </button>
                  )}
                  {item.can_delete && (
                    <button type="button" onClick={() => void handleDelete(item)} aria-label="Hapus usulan" title="Hapus usulan" className={secondaryButton}>
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </button>
                  )}
                </>
              }
            />
          ))
        )}
        {data && <Pagination pagination={data.pagination} onPage={(page) => setFilters((f) => ({ ...f, page }))} />}
      </section>

      {formTarget && (
        <RiskProposalFormModal
          target={formTarget === "new" ? null : formTarget}
          periods={periods}
          functions={functions}
          categories={categories}
          defaultPeriodId={typeof filters.period_id === "number" ? filters.period_id : periods[0]?.id}
          defaultFunctionId={me?.simanris_function_id ?? undefined}
          onClose={() => setFormTarget(null)}
          onSaved={(msg) => afterChange(msg)}
        />
      )}
      {stage?.type === "forward" && <ForwardModal target={stage.item} onClose={() => setStage(null)} onSaved={afterChange} />}
      {stage?.type === "status" && <StatusModal target={stage.item} onClose={() => setStage(null)} onSaved={afterChange} />}
      {stage?.type === "decide" && <DecisionModal target={stage.item} onClose={() => setStage(null)} onSaved={afterChange} />}
    </div>
  );
}

const riskOptionLabel = (r: Pick<ReferenceRiskItem, "risk_code" | "risk_event">) => {
  const text = `${r.risk_code ? `${r.risk_code} · ` : ""}${r.risk_event.replace(/\s+/g, " ")}`;
  return text.length > 110 ? `${text.slice(0, 110)}…` : text;
};

const TYPE_OPTIONS: [RiskProposalType, string][] = [
  ["new", "Risiko baru"],
  ["update", "Update risiko lama"],
  ["same", "Sama, tidak berubah"],
];

/** Penanda pilihan "Lainnya" di daftar sasaran. */
const OWN_OBJECTIVE = "__lainnya";

function RiskProposalFormModal({
  target,
  periods,
  functions,
  categories,
  defaultPeriodId,
  defaultFunctionId,
  onClose,
  onSaved,
}: {
  target: RiskProposalItem | null;
  periods: PeriodItem[];
  functions: RiskFunctionItem[];
  categories: RiskCategoryItem[];
  defaultPeriodId?: number;
  defaultFunctionId?: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [periodId, setPeriodId] = useState<number | "">(target?.period_id ?? defaultPeriodId ?? "");
  const [functionId, setFunctionId] = useState<number | "">(target?.function_id ?? defaultFunctionId ?? "");
  const [type, setType] = useState<RiskProposalType>(target?.proposal_type ?? "new");
  const [referenceId, setReferenceId] = useState<number | "">(target?.reference_risk_id ?? "");
  const [reference, setReference] = useState<{ key: string; data: ReferenceRiskData | null; failed: boolean } | null>(null);
  const [objective, setObjective] = useState(target?.objective ?? "");
  // Sasaran ditulis sendiri karena tidak ada di pilihan.
  const [ownObjective, setOwnObjective] = useState(false);
  const [process, setProcess] = useState(target?.business_process ?? "");
  const [categoryId, setCategoryId] = useState<number | "">(target?.risk_category_id ?? "");
  const [source, setSource] = useState(target?.risk_source ?? "");
  const [risk, setRisk] = useState(target?.risk_description ?? "");
  const [cause, setCause] = useState(target?.cause_or_reason ?? "");
  const [impact, setImpact] = useState(target?.potential_impact ?? "");
  const [issue, setIssue] = useState(target?.related_issue ?? "");
  const [dirty, setDirty] = useState(false);
  const { confirmLeave } = useUnsavedChanges(dirty);
  const requestClose = async () => {
    if (await confirmLeave()) onClose();
  };
  const confirmAction = useConfirm();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const clearError = (field: string) => setErrors((e) => ({ ...e, [field]: "" }));
  const resubmit = target?.status === "rejected";

  // Pilihan sasaran, contoh proses bisnis, dan risiko lama mengikuti periode dan fungsi yang dipilih.
  const usesOld = type !== "new";
  const referenceKey = periodId !== "" && functionId !== "" ? `${periodId}-${functionId}` : null;
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!referenceKey || periodId === "" || functionId === "") return;
    let alive = true;
    setReference(null);
    simanrisApi
      .getReferenceRisks(periodId, functionId)
      .then((data) => alive && setReference({ key: referenceKey, data, failed: false }))
      .catch(() => alive && setReference({ key: referenceKey, data: null, failed: true }));
    return () => {
      alive = false;
    };
  }, [referenceKey, periodId, functionId, attempt]);

  const loaded = reference?.key === referenceKey ? reference : null;
  const risks = useMemo<ReferenceRiskItem[]>(() => {
    const list = loaded?.data?.risks ?? [];
    // Pilihan yang sudah tersimpan tetap tampil walau daftarnya sudah berganti.
    if (!loaded?.data || !target?.reference_risk_id || !target.reference_risk_event || list.some((r) => r.id === target.reference_risk_id)) return list;
    if (target.period_id !== periodId || target.function_id !== functionId) return list;
    return [
      { id: target.reference_risk_id, risk_code: target.reference_risk_code, ...(target.proposal_type === "same" ? { objective: target.objective, business_process: target.business_process, risk_category_id: target.risk_category_id, risk_source: target.risk_source } : { objective: null, business_process: null, risk_category_id: null, risk_source: null }), risk_event: target.reference_risk_event, risk_cause: target.proposal_type === "same" ? target.cause_or_reason : null, potential_impact: target.proposal_type === "same" ? target.potential_impact : null, inherent_level: null, residual_level: null },
      ...list,
    ];
  }, [loaded, target, periodId, functionId]);
  const picked = usesOld ? risks.find((r) => r.id === referenceId) ?? null : null;

  // Jenis "sama": hanya bagian yang kosong di data lama yang ditanyakan.
  const asks = (old: string | number | null | undefined) => type !== "same" || Boolean(picked && !String(old ?? "").trim());
  const needsCause = asks(picked?.risk_cause);
  const needsObjective = asks(picked?.objective);
  const needsProcess = asks(picked?.business_process);
  const needsCategory = asks(picked?.risk_category_id);
  const needsSource = asks(picked?.risk_source);
  const fillsBlanks = type === "same" && (needsCause || needsObjective || needsProcess || needsCategory || needsSource);

  // Sasaran dari data lama atau yang sudah tersimpan tetap bisa dipilih walau tidak ada di daftar.
  const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const objectives = [...(loaded?.data?.objectives ?? [])];
  for (const text of [picked?.objective, target?.objective]) {
    if (text && !objectives.some((o) => sameText(o, text))) objectives.push(text);
  }
  const writesObjective = Boolean(loaded) && (ownObjective || objectives.length === 0);

  /** Isi form dari risiko lama. Tulisan yang sudah diketik sendiri tidak ditimpa. */
  const pickReference = (next: ReferenceRiskItem | null) => {
    const swap = (value: string, before: string | null | undefined, after: string | null | undefined) =>
      value.trim() === "" || value === (before ?? "").slice(0, 5000) ? (after ?? "").slice(0, 5000) : value;
    setRisk((v) => swap(v, picked?.risk_event, next?.risk_event));
    setCause((v) => swap(v, picked?.risk_cause, next?.risk_cause));
    setImpact((v) => swap(v, picked?.potential_impact, next?.potential_impact));
    setProcess((v) => swap(v, picked?.business_process, next?.business_process));
    if (!ownObjective || !objective.trim()) {
      setOwnObjective(false);
      setObjective((v) => swap(v, picked?.objective, next?.objective));
    }
    setCategoryId((v) => (v === "" || v === picked?.risk_category_id ? next?.risk_category_id ?? "" : v));
    setSource((v) => swap(v, picked?.risk_source, next?.risk_source));
    setReferenceId(next?.id ?? "");
    setErrors((e) => ({ ...e, reference_risk_id: "" }));
  };

  const submit = async () => {
    const local: Record<string, string> = {};
    if (periodId === "") local.period_id = "Periode wajib dipilih.";
    if (functionId === "") local.function_id = "Fungsi wajib dipilih.";
    if (usesOld && !picked) local.reference_risk_id = "Pilih risiko lamanya dulu.";
    if (!usesOld || picked) {
      if (needsObjective && !objective.trim()) local.objective = writesObjective ? "Sasaran wajib diisi." : "Sasaran wajib dipilih.";
      if (needsProcess && !process.trim()) local.business_process = "Proses bisnis wajib diisi.";
      if (needsCategory && categoryId === "") local.risk_category_id = "Kategori risiko wajib dipilih.";
      if (needsSource && !source) local.risk_source = "Sumber risiko wajib dipilih.";
      if (needsCause && !cause.trim()) local.cause_or_reason = "Penyebab wajib diisi.";
    }
    if (Object.keys(local).length > 0 || periodId === "" || functionId === "") {
      setErrors(local);
      setError("Masih ada isian yang belum lengkap. Lihat tulisan merah di bawah.");
      return;
    }
    const ok = await confirmAction({
      action: target && !resubmit ? "update" : "submit",
      entity: "usulan risiko",
      details: [
        { label: "Fungsi", value: functions.find((fn) => fn.id === functionId)?.name ?? "-" },
        { label: "Periode", value: periods.find((p) => p.id === periodId)?.period_name ?? "-" },
        { label: "Jenis", value: TYPE_OPTIONS.find(([v]) => v === type)?.[1] ?? "-" },
      ],
      message: resubmit
        ? "Usulan kembali ke PIC Fungsi dan diperiksa lagi dari awal."
        : target
          ? undefined
          : "Usulan dikirim ke PIC Fungsi tujuan. Nama Anda tercatat sebagai pengusul.",
    });
    if (!ok) return;
    setSaving(true);
    setErrors({});
    setError(null);
    const payload = { period_id: periodId, function_id: functionId, proposal_type: type, reference_risk_id: picked?.id ?? null, objective: needsObjective ? objective : null, business_process: needsProcess ? process : null, risk_category_id: needsCategory && categoryId !== "" ? categoryId : null, risk_source: needsSource ? source || null : null, risk_description: risk, cause_or_reason: needsCause ? cause : "", potential_impact: impact || null, related_issue: issue || null };
    try {
      if (target) {
        await simanrisApi.updateRiskProposal(target.id, payload);
        onSaved(resubmit ? "Usulan risiko dikirim ulang ke PIC Fungsi." : "Usulan risiko berhasil diperbarui.");
      } else {
        await simanrisApi.createRiskProposal(payload);
        onSaved("Usulan risiko berhasil dikirim. Terima kasih atas partisipasi Anda.");
      }
    } catch (err) {
      setErrors(extractFieldErrors(err));
      setError(extractApiErrorMessage(err, "Gagal menyimpan usulan risiko."));
    } finally {
      setSaving(false);
    }
  };

  const radioCard = (active: boolean) =>
    `flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${active ? "border-[#005baa] bg-blue-50 font-semibold text-[#004281]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`;

  return (
    <Modal
      title={resubmit ? "Perbaiki Usulan Risiko" : target ? "Ubah Usulan Risiko" : "Ajukan Usulan Risiko"}
      subtitle={resubmit ? "Setelah dikirim ulang, usulan diperiksa PIC Fungsi dari awal." : "Usulan dapat diubah atau dihapus selama belum diproses PIC Fungsi."}
      onClose={() => void requestClose()}
      footer={
        <>
          <button type="button" onClick={() => void requestClose()} className={secondaryButton}>
            Batal
          </button>
          <button type="button" onClick={() => void submit()} disabled={saving || (type !== "same" && (!risk.trim() || !cause.trim()))} className={primaryButton}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {resubmit ? "Kirim Ulang" : target ? "Simpan Perubahan" : "Kirim Usulan"}
          </button>
        </>
      }
    >
      <div className="space-y-4" onChange={() => setDirty(true)}>
        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
        {resubmit && target?.review_notes && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            <span className="font-semibold">Alasan ditolak{target.reviewed_by_name ? ` (${target.reviewed_by_name})` : ""}:</span> {target.review_notes}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-700">
            Periode
            <select value={periodId} onChange={(e) => {
                pickReference(null);
                setPeriodId(e.target.value ? Number(e.target.value) : "");
              }}
              className={`mt-1 ${inputClass}`}
            >
              <option value="">Pilih periode</option>
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.period_name}
                </option>
              ))}
            </select>
            <FieldError message={errors.period_id} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Fungsi tujuan usulan
            <select value={functionId} onChange={(e) => {
                pickReference(null);
                setFunctionId(e.target.value ? Number(e.target.value) : "");
              }}
              className={`mt-1 ${inputClass}`}
            >
              <option value="">Pilih fungsi</option>
              {functions.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.function_id} />
          </label>
        </div>
        <fieldset>
          <legend className="text-xs font-semibold text-slate-700">Risiko ini baru, berubah, atau sama seperti dulu?</legend>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
            {TYPE_OPTIONS.map(([value, label]) => (
              <label key={value} className={radioCard(type === value)}>
                <input
                  type="radio"
                  name="proposal_type"
                  checked={type === value}
                  onChange={() => {
                    if (value === "new") pickReference(null);
                    setType(value);
                  }}
                  className="accent-[#005baa]"
                />
                {label}
              </label>
            ))}
          </div>
          <FieldError message={errors.proposal_type} />
        </fieldset>
        {usesOld && (
          <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
            {!referenceKey ? (
              <p className="text-xs text-slate-600">Pilih periode dan fungsi dulu supaya daftar risikonya muncul.</p>
            ) : !loaded ? (
              <p className="flex items-center gap-2 text-xs text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-[#005baa]" /> Memuat risiko lama...
              </p>
            ) : loaded.failed ? (
              <p className="text-xs text-red-700" role="alert">
                Daftar risiko lama gagal dimuat.{" "}
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-semibold underline">
                  Coba lagi
                </button>
              </p>
            ) : risks.length === 0 ? (
              <p className="text-xs text-slate-600">Belum ada risiko lama untuk fungsi ini. Pilih &ldquo;Risiko baru&rdquo;.</p>
            ) : (
              <label className="block text-xs font-semibold text-slate-700">
                Risiko lama yang mana? <span className="text-red-500">*</span>
                <select
                  value={referenceId}
                  onChange={(e) => pickReference(risks.find((r) => r.id === Number(e.target.value)) ?? null)}
                  className={`mt-1 ${inputClass}`}
                >
                  <option value="">Pilih risiko lama</option>
                  {risks.map((r) => (
                    <option key={r.id} value={r.id}>
                      {riskOptionLabel(r)}
                    </option>
                  ))}
                </select>
                {loaded.data?.period_name && <span className="mt-1 block font-normal text-slate-500">Dari data {loaded.data.period_name}, {risks.length} risiko.</span>}
              </label>
            )}
            {picked && (
              <div className="rounded-lg bg-white px-3 py-2 text-xs text-slate-700">
                <p className="whitespace-pre-line">{picked.risk_event}</p>
                {type === "same" && picked.risk_cause?.trim() && <p className="mt-1 whitespace-pre-line">Penyebab: {picked.risk_cause}</p>}
                {type === "same" && picked.potential_impact?.trim() && <p className="mt-1 whitespace-pre-line">Dampak: {picked.potential_impact}</p>}
                {type === "same" && picked.objective && <p className="mt-1">Sasaran: {picked.objective}</p>}
                {type === "same" && picked.business_process && <p className="mt-1">Proses bisnis: {picked.business_process}</p>}
                {type === "same" && (picked.risk_category_id !== null || picked.risk_source) && (
                  <p className="mt-1">
                    Kategori dan sumber: {[categories.find((c) => c.id === picked.risk_category_id)?.name, picked.risk_source].filter(Boolean).join(", ")}
                  </p>
                )}
                {(picked.inherent_level !== null || picked.residual_level !== null) && (
                  <p className="mt-1 tabular-nums text-slate-500">
                    Inheren {picked.inherent_level ?? "-"}, residual {picked.residual_level ?? "-"}
                  </p>
                )}
              </div>
            )}
            <FieldError message={errors.reference_risk_id} />
          </div>
        )}
        {picked && (
          <p className="text-xs text-slate-600">
            {fillsBlanks ? "Data risiko lama dipakai apa adanya. Lengkapi hanya bagian yang masih kosong di data lama." : type === "same" ? "Data risiko lama dipakai apa adanya, jadi tidak perlu diisi ulang." : "Isian di bawah diambil dari risiko lama. Ubah bagian yang berubah saja."}
          </p>
        )}
        {needsObjective && (
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Sasaran yang terkait <span className="text-red-500">*</span>
              {(!loaded || objectives.length > 0) && (
                <select
                  value={ownObjective ? OWN_OBJECTIVE : objectives.find((o) => sameText(o, objective)) ?? ""}
                  disabled={!loaded}
                  onChange={(e) => {
                    clearError("objective");
                    setOwnObjective(e.target.value === OWN_OBJECTIVE);
                    setObjective(e.target.value === OWN_OBJECTIVE ? "" : e.target.value);
                  }}
                  className={`mt-1 ${inputClass}`}
                >
                  <option value="">{!referenceKey ? "Pilih periode dan fungsi dulu" : loaded ? "Pilih sasaran" : "Memuat pilihan..."}</option>
                  {objectives.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                  {loaded && <option value={OWN_OBJECTIVE}>Lainnya, tulis sendiri</option>}
                </select>
              )}
            </label>
            {writesObjective && (
              <textarea
                rows={2}
                maxLength={2000}
                value={objective}
                onChange={(e) => {
                  clearError("objective");
                  setObjective(e.target.value);
                }}
                aria-label="Tulis sasaran"
                placeholder="Tulis sasaran atau tujuan kegiatannya"
                className={`mt-1 ${inputClass}`}
              />
            )}
            {loaded?.failed && !usesOld && (
              <p className="mt-1 text-xs text-red-700" role="alert">
                Pilihan sasaran gagal dimuat.{" "}
                <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-semibold underline">
                  Coba lagi
                </button>
              </p>
            )}
            <FieldError message={errors.objective} />
          </div>
        )}
        {needsProcess && (
          <label className="block text-xs font-semibold text-slate-700">
            Proses bisnis <span className="text-red-500">*</span>
            <input
              list="risk-business-processes"
              maxLength={2000}
              value={process}
              onChange={(e) => {
                clearError("business_process");
                setProcess(e.target.value);
              }}
              placeholder="Kegiatan tempat risiko ini muncul, contoh: Pengujian sampel"
              className={`mt-1 ${inputClass}`}
            />
            <datalist id="risk-business-processes">
              {loaded?.data?.business_processes.map((text) => <option key={text} value={text} />)}
            </datalist>
            <FieldError message={errors.business_process} />
          </label>
        )}
        {(needsCategory || needsSource) && (
          <div className="grid gap-3 sm:grid-cols-2">
            {needsCategory && (
              <label className="block text-xs font-semibold text-slate-700">
                Kategori risiko <span className="text-red-500">*</span>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    clearError("risk_category_id");
                    setCategoryId(e.target.value ? Number(e.target.value) : "");
                  }}
                  className={`mt-1 ${inputClass}`}
                >
                  <option value="">Pilih kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.risk_category_id} />
              </label>
            )}
            {needsSource && (
              <label className="block text-xs font-semibold text-slate-700">
                Sumber risiko <span className="text-red-500">*</span>
                <select
                  value={source}
                  onChange={(e) => {
                    clearError("risk_source");
                    setSource(e.target.value);
                  }}
                  className={`mt-1 ${inputClass}`}
                >
                  <option value="">Pilih sumber</option>
                  {RISK_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s === "Internal" ? "Internal (dari dalam balai)" : "Eksternal (dari luar balai)"}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.risk_source} />
              </label>
            )}
          </div>
        )}
        {type !== "same" && (
          <label className="block text-xs font-semibold text-slate-700">
            {type === "update" ? "Nama risiko setelah di-update" : "Apa nama risikonya?"} <span className="text-red-500">*</span>
            <textarea rows={3} maxLength={5000} value={risk} onChange={(e) => setRisk(e.target.value)} placeholder="Contoh: Sampel rusak saat pengiriman ke laboratorium" className={`mt-1 ${inputClass}`} />
            <FieldError message={errors.risk_description} />
          </label>
        )}
        {needsCause && (
          <label className="block text-xs font-semibold text-slate-700">
            Penyebab / alasan mengapa ini menjadi risiko <span className="text-red-500">*</span>
            <textarea rows={3} maxLength={5000} value={cause} onChange={(e) => setCause(e.target.value)} placeholder="Contoh: Kotak pendingin tidak tersedia di semua kendaraan" className={`mt-1 ${inputClass}`} />
            <FieldError message={errors.cause_or_reason} />
          </label>
        )}
        {type !== "same" && (
          <label className="block text-xs font-semibold text-slate-700">
            Dampak (opsional)
            <textarea rows={2} maxLength={5000} value={impact} onChange={(e) => setImpact(e.target.value)} placeholder="Contoh: Hasil uji tidak valid dan harus sampling ulang" className={`mt-1 ${inputClass}`} />
            <FieldError message={errors.potential_impact} />
          </label>
        )}
        <label className="block text-xs font-semibold text-slate-700">
          Isu internal/eksternal terkait (opsional)
          <textarea rows={2} maxLength={2000} value={issue} onChange={(e) => setIssue(e.target.value)} className={`mt-1 ${inputClass}`} />
          <FieldError message={errors.related_issue} />
        </label>
        <p className="flex items-start gap-1.5 text-xs text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#005baa]" />
          Nama Anda tercatat sebagai pengusul dan terlihat oleh PIC serta Katim fungsi tujuan.
        </p>
      </div>
    </Modal>
  );
}

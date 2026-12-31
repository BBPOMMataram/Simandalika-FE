"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  Info,
  Loader2,
  Paperclip,
  Plus,
} from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { ManrisFunctionDetail } from "./ManrisFunctionDetail";
import { ManrisTable, ReferenceRisksModal, type ManrisRow } from "./ManrisRecapPanel";
import { SubmissionWindowBanner } from "./SubmissionWindowBanner";
import { PeriodButtons } from "./OpenPeriodModal";
import { useConfirm } from "../shared/ConfirmDialog";
import { useToast } from "../shared/Toast";
import { useUnsavedChanges } from "../shared/useUnsavedChanges";
import {
  MANRIS_VERIFICATION_LABELS,
  type ManrisChangeType,
  type ManrisProposalItem,
  type ManrisRecapData,
  type ManrisVerificationStatus,
  type PeriodItem,
  type RiskFunctionItem,
} from "../types";
import {
  FieldError,
  Modal,
  ReadOnlyBanner,
  extractFieldErrors,
  inputClass,
  primaryButton,
  secondaryButton,
} from "./shared";

const MAX_FILE_MB = 10;
const ACCEPTED_FILES = ".pdf,.docx,.jpg,.jpeg,.png";

/** none = fungsi yang belum mengisi. */
type StatusFilter = ManrisVerificationStatus | "none" | "";

/**
 * Menu Usulan Manris (/simanris/usulan-manris) — laporan inisiasi manajemen risiko per fungsi.
 * - Katim terikat pada fungsinya: hanya dapat mengisi/mengubah Usulan Manris untuk fungsi itu. Admin MR: semua fungsi.
 * - Pimpinan: lihat & ekspor saja. PIC Fungsi: lihat saja, hanya fungsinya.
 * - Ubah/hapus: penginput, Katim fungsi itu, PIC fungsi, Admin MR. Ubah status: PIC Balai.
 * Satu laporan per fungsi per periode; aturan ditegakkan ulang di backend.
 * Satu tabel per periode, satu baris per fungsi: acuan periode sebelumnya, isian Katim, dan hasil rapat.
 */
export function ManrisProposalView() {
  const { me, can } = useSimanrisActor();
  // Dinaikkan setiap PIC mengubah jadwal agar banner jadwal ikut diperbarui.
  const [scheduleVersion, setScheduleVersion] = useState(0);
  // Izin isi berlingkup fungsi: tombol muncul bila ada izin untuk setidaknya satu fungsi.
  const canCreate = Boolean(me?.permissions.includes("manris.create"));
  const canExport = can("manris.export");

  const [periods, setPeriods] = useState<PeriodItem[]>([]);
  const [functions, setFunctions] = useState<RiskFunctionItem[]>([]);
  const fillScope = me?.function_scopes?.["manris.create"];
  const fillFunctions = useMemo(
    () => (fillScope ? functions.filter((f) => fillScope.includes(f.id)) : functions),
    [functions, fillScope],
  );
  const [periodId, setPeriodId] = useState<number | null>(null);
  const [status, setStatus] = useState<StatusFilter>("");
  const [recap, setRecap] = useState<ManrisRecapData | null>(null);
  const [reports, setReports] = useState<ManrisProposalItem[]>([]);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();
  const confirmAction = useConfirm();
  const [exporting, setExporting] = useState<"recap" | "reports" | null>(null);

  const [formTarget, setFormTarget] = useState<{ item: ManrisProposalItem | null } | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<ManrisProposalItem | null>(null);

  useEffect(() => {
    simanrisApi
      .getMasterOptions()
      .then((opts) => {
        setPeriods(opts.periods);
        setFunctions(opts.functions);
        setPeriodId((p) => p ?? opts.periods[0]?.id ?? null);
      })
      .catch((err) => setError(extractApiErrorMessage(err, "Gagal memuat data periode dan fungsi.")));
  }, []);

  useEffect(() => {
    if (periodId === null) return;
    let alive = true;
    setError(null);
    Promise.all([simanrisApi.getManrisRecap(periodId), simanrisApi.listManrisProposals({ period_id: periodId, per_page: 100 })])
      .then(([r, list]) => {
        if (!alive) return;
        setRecap(r);
        setReports(list.items);
      })
      .catch((err) => alive && setError(extractApiErrorMessage(err, "Gagal memuat Usulan Manris.")));
    return () => {
      alive = false;
    };
  }, [periodId, version]);

  const current = recap?.period.id === periodId ? recap : null;
  const rows = useMemo<ManrisRow[]>(
    () => (current?.functions ?? []).map((fn) => ({ fn, report: reports.find((r) => r.function_id === fn.function_id) ?? null })),
    [current, reports],
  );
  const shown = status === "" ? rows : rows.filter((r) => (r.report?.verification_status ?? "none") === status);
  const detailRow = rows.find((r) => r.fn.function_id === detailId) ?? null;

  const handleExport = async (kind: "recap" | "reports") => {
    if (periodId === null) return;
    setExporting(kind);
    setError(null);
    try {
      if (kind === "recap") await simanrisApi.downloadManrisRecapExcel(periodId);
      else await simanrisApi.downloadManrisProposalsExcel({ period_id: periodId });
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengunduh Excel."));
    } finally {
      setExporting(null);
    }
  };

  const afterChange = (message: string) => {
    toast.success(message);
    setFormTarget(null);
    setVerifyTarget(null);
    setDetailId(null);
    setVersion((v) => v + 1);
  };

  const handlePeriodSaved = async (message: string, period?: PeriodItem) => {
    toast.success(message);
    setScheduleVersion((v) => v + 1);
    if (!period) return;
    try {
      setPeriods((await simanrisApi.getMasterOptions()).periods);
    } catch {
      setPeriods((prev) => [period, ...prev]);
    }
    setPeriodId(period.id);
  };

  const handleDelete = async (item: ManrisProposalItem) => {
    setError(null);
    try {
      const ok = await confirmAction({
        action: "delete",
        entity: "Usulan Manris",
        message: (
          <>
            Laporan <strong>{item.function_name}</strong> periode {item.period_name} akan dihapus. Setelah itu fungsi ini dapat melapor ulang.
          </>
        ),
        onConfirm: () => simanrisApi.deleteManrisProposal(item.id),
      });
      if (ok) afterChange("Usulan Manris dihapus.");
    } catch (err) {
      setDetailId(null);
      setError(extractApiErrorMessage(err, "Gagal menghapus Usulan Manris."));
    }
  };

  const readOnlyReason = useMemo(() => {
    if (canCreate) return null;
    if (me?.is_katim && !me.is_pimpinan && !me.simanris_function_id) return "Fungsi Anda belum terdeteksi sehingga belum dapat mengisi Usulan Manris. Hubungi PIC Balai.";
    if (me?.is_pimpinan) return "Pimpinan memiliki akses lihat dan ekspor pada Usulan Manris.";
    if (me?.is_tim_manris) return "PIC Fungsi dapat melihat Usulan Manris fungsinya. Pengisiannya oleh Katim.";
    return "Akun Anda hanya memiliki akses lihat pada Usulan Manris.";
  }, [canCreate, me]);

  return (
    <div className="space-y-5">
      <SubmissionWindowBanner key={scheduleVersion} type="manris_proposal" />
      {readOnlyReason && <ReadOnlyBanner>{readOnlyReason}</ReadOnlyBanner>}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <select value={periodId ?? ""} onChange={(e) => setPeriodId(Number(e.target.value))} className={`${inputClass} !w-52`} aria-label="Periode">
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.period_name}
              </option>
            ))}
          </select>
          {rows.length > 1 && (
            <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className={`${inputClass} !w-48`} aria-label="Status">
              <option value="">Semua status</option>
              <option value="none">Belum diisi</option>
              {(Object.keys(MANRIS_VERIFICATION_LABELS) as ManrisVerificationStatus[]).map((s) => (
                <option key={s} value={s}>
                  {MANRIS_VERIFICATION_LABELS[s]}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {can("period.manage") && (
            <PeriodButtons
              periods={periods}
              periodId={periodId}
              onSaved={(message, created) => void handlePeriodSaved(message, created)}
              onScheduleChanged={() => setScheduleVersion((v) => v + 1)}
            />
          )}
          <button type="button" onClick={() => void handleExport("recap")} disabled={exporting !== null || !current} className={secondaryButton}>
            {exporting === "recap" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Unduh Rekap
          </button>
          {canExport && (
            <button type="button" onClick={() => void handleExport("reports")} disabled={exporting !== null || !current} className={secondaryButton}>
              {exporting === "reports" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Unduh Usulan
            </button>
          )}
          {canCreate && (
            <button type="button" onClick={() => setFormTarget({ item: null })} className={primaryButton}>
              <Plus className="h-4 w-4" />
              Isi Usulan Manris
            </button>
          )}
        </div>
      </div>

      {!current && !error && <Loader2 className="mx-auto my-12 h-5 w-5 animate-spin text-[#005baa]" />}
      {current && (
        <ManrisTable
          recap={current}
          rows={shown}
          onDetail={setDetailId}
          onVerify={setVerifyTarget}
          onEdit={(item) => setFormTarget({ item })}
        />
      )}

      {detailRow && current && !formTarget && (
        <ManrisFunctionDetail
          recap={current}
          row={detailRow}
          onClose={() => setDetailId(null)}
          onEdit={(item) => setFormTarget({ item })}
          onDelete={(item) => void handleDelete(item)}
        />
      )}
      {formTarget && (
        <ManrisFormModal
          target={formTarget.item}
          periods={periods}
          functions={formTarget.item ? functions : fillFunctions}
          defaultPeriodId={periodId ?? periods[0]?.id}
          defaultFunctionId={me?.simanris_function_id ?? undefined}
          onClose={() => setFormTarget(null)}
          onSaved={afterChange}
        />
      )}
      {verifyTarget && <VerifyModal item={verifyTarget} onClose={() => setVerifyTarget(null)} onSaved={() => afterChange("Status diperbarui.")} />}
    </div>
  );
}

function ManrisFormModal({
  target,
  periods,
  functions,
  defaultPeriodId,
  defaultFunctionId,
  onClose,
  onSaved,
}: {
  target: ManrisProposalItem | null;
  periods: PeriodItem[];
  functions: RiskFunctionItem[];
  defaultPeriodId?: number;
  defaultFunctionId?: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [periodId, setPeriodId] = useState<number | "">(target?.period_id ?? defaultPeriodId ?? "");
  const [functionId, setFunctionId] = useState<number | "">(target?.function_id ?? defaultFunctionId ?? "");
  const [totalRisks, setTotalRisks] = useState<string>(target ? String(target.total_risks) : "");
  const [hasChanges, setHasChanges] = useState<boolean | null>(target ? target.has_risk_changes : null);
  const [changeType, setChangeType] = useState<Exclude<ManrisChangeType, "same_as_last_year"> | "">(
    target && target.change_type !== "same_as_last_year" ? target.change_type : ""
  );
  const [newCount, setNewCount] = useState<string>(target?.new_risk_count ? String(target.new_risk_count) : "");
  const [modifiedCount, setModifiedCount] = useState<string>(target?.modified_risk_count ? String(target.modified_risk_count) : "");
  const [changeSummary, setChangeSummary] = useState(target?.change_summary ?? "");
  const [driveLink, setDriveLink] = useState(target?.supporting_drive_link ?? "");
  const [notulensiText, setNotulensiText] = useState(target?.notulensi_text ?? "");
  const [notulensiLink, setNotulensiLink] = useState(target?.notulensi_link ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const [dirty, setDirty] = useState(false);
  const { confirmLeave } = useUnsavedChanges(dirty);
  const requestClose = async () => {
    if (await confirmLeave()) onClose();
  };
  const confirmAction = useConfirm();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  // Acuan periode sebelumnya untuk periode yang dipilih.
  const [recap, setRecap] = useState<ManrisRecapData | null>(null);
  const [showReference, setShowReference] = useState(false);
  // Selama jumlahnya belum diketik sendiri, jumlah mengikuti acuan ditambah risiko baru.
  const [totalTyped, setTotalTyped] = useState(Boolean(target));

  useEffect(() => {
    if (periodId === "") return;
    let alive = true;
    setRecap(null);
    simanrisApi
      .getManrisRecap(periodId)
      .then((d) => alive && setRecap(d))
      .catch(() => undefined); // Acuan hanya membantu; server tetap memeriksa isian.
    return () => {
      alive = false;
    };
  }, [periodId]);

  const referenceFn = recap?.functions.find((f) => f.function_id === functionId) ?? null;
  const referenceTotal = referenceFn?.reference_total ?? null;
  const referenceName = recap?.reference_period?.period_name ?? "periode sebelumnya";

  const total = Number(totalRisks || 0);
  const nNew = changeType === "new_only" || changeType === "both" ? Number(newCount || 0) : 0;
  const nMod = changeType === "modified_only" || changeType === "both" ? Number(modifiedCount || 0) : 0;
  const exceeds = hasChanges === true && changeType !== "" && nNew + nMod > total;
  const suggested = referenceTotal === null || hasChanges === null ? null : referenceTotal + (hasChanges ? nNew : 0);
  const lockedTotal = hasChanges === false && referenceTotal !== null;
  const difference = suggested === null || totalRisks === "" ? 0 : total - suggested;

  useEffect(() => {
    if (suggested !== null && (lockedTotal || !totalTyped)) setTotalRisks(String(suggested));
  }, [suggested, lockedTotal, totalTyped]);

  const driveLooksExternal = driveLink.trim() !== "" && !/^https:\/\/(drive|docs)\.google\.com\//i.test(driveLink.trim());
  const hasExistingFile = Boolean(target?.notulensi_file) && !removeFile;
  const hasNotulensi = notulensiText.trim() !== "" || notulensiLink.trim() !== "" || file !== null || hasExistingFile;

  const pickFile = (f: File | null) => {
    setErrors((e) => ({ ...e, notulensi_file: "" }));
    if (f && f.size > MAX_FILE_MB * 1024 * 1024) {
      setErrors((e) => ({ ...e, notulensi_file: `Ukuran berkas maksimal ${MAX_FILE_MB} MB.` }));
      setFile(null);
      return;
    }
    setFile(f);
  };

  const submit = async () => {
    const local: Record<string, string> = {};
    if (periodId === "") local.period_id = "Periode wajib dipilih.";
    if (functionId === "") local.function_id = "Fungsi wajib dipilih.";
    if (totalRisks === "" || total < 0) local.total_risks = "Jumlah risiko wajib diisi.";
    if (hasChanges === null) local.has_risk_changes = 'Jawab pertanyaan "Ada risiko berubah?".';
    if (hasChanges && changeType === "") local.change_type = "Pilih jenis perubahan.";
    if (hasChanges && (changeType === "new_only" || changeType === "both") && nNew < 1) local.new_risk_count = "Jumlah risiko baru minimal 1.";
    if (hasChanges && (changeType === "modified_only" || changeType === "both") && nMod < 1) local.modified_risk_count = "Jumlah risiko berubah minimal 1.";
    if (exceeds) local.total_risks = `Risiko baru (${nNew}) + berubah (${nMod}) melebihi jumlah risiko (${total}).`;
    if (!driveLink.trim()) local.supporting_drive_link = "Link data dukung wajib diisi.";
    if (!hasNotulensi) local.notulensi = "Isi minimal salah satu: teks, link, atau berkas notulensi.";
    if (Object.keys(local).length > 0 || periodId === "" || functionId === "" || hasChanges === null) {
      setErrors(local);
      return;
    }

    const ok = await confirmAction({
      action: target ? "update" : "create",
      entity: "Usulan Manris",
      details: [
        { label: "Fungsi", value: functions.find((fn) => fn.id === functionId)?.name ?? "-" },
        { label: "Periode", value: periods.find((p) => p.id === periodId)?.period_name ?? "-" },
        { label: "Jumlah risiko", value: total },
        { label: "Ada risiko berubah", value: hasChanges ? `Ya (baru ${nNew}, berubah ${nMod})` : "Tidak" },
      ],
    });
    if (!ok) return;

    setSaving(true);
    setErrors({});
    setError(null);
    const payload = {
      period_id: periodId,
      function_id: functionId,
      total_risks: total,
      has_risk_changes: hasChanges,
      change_type: hasChanges && changeType !== "" ? changeType : null,
      new_risk_count: nNew,
      modified_risk_count: nMod,
      change_summary: hasChanges ? changeSummary : null,
      supporting_drive_link: driveLink.trim(),
      notulensi_text: notulensiText,
      notulensi_link: notulensiLink.trim(),
      notulensi_file: file,
      remove_notulensi_file: removeFile && !file,
    };
    try {
      if (target) {
        await simanrisApi.updateManrisProposal(target.id, payload);
        onSaved("Usulan Manris berhasil diperbarui.");
      } else {
        await simanrisApi.createManrisProposal(payload);
        onSaved("Usulan Manris berhasil disimpan.");
      }
    } catch (err) {
      setErrors(extractFieldErrors(err));
      setError(extractApiErrorMessage(err, "Gagal menyimpan Usulan Manris."));
    } finally {
      setSaving(false);
    }
  };

  const radioCard = (active: boolean) =>
    `flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${active ? "border-[#005baa] bg-blue-50 font-semibold text-[#004281]" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`;

  if (showReference && referenceFn) {
    return <ReferenceRisksModal highMin={recap?.high_level_min ?? 16} periodName={referenceName} fn={referenceFn} onClose={() => setShowReference(false)} />;
  }

  return (
    <Modal
      wide
      title={target ? "Ubah Usulan Manris" : "Isi Usulan Manris"}
      subtitle="Satu laporan per fungsi per periode. Laporan yang diubah setelah disetujui akan kembali menunggu tinjauan."
      onClose={() => void requestClose()}
      footer={
        <>
          <button type="button" onClick={() => void requestClose()} className={secondaryButton}>
            Batal
          </button>
          <button type="button" onClick={() => void submit()} disabled={saving} className={primaryButton}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {target ? "Simpan Perubahan" : "Simpan Laporan"}
          </button>
        </>
      }
    >
      <div className="space-y-5" onChange={() => setDirty(true)}>
        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-slate-700">
            Periode
            <select value={periodId} onChange={(e) => setPeriodId(e.target.value ? Number(e.target.value) : "")} className={`mt-1 ${inputClass}`}>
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
            Fungsi kerja
            <select value={functionId} onChange={(e) => setFunctionId(e.target.value ? Number(e.target.value) : "")} className={`mt-1 ${inputClass}`}>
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

        {recap && functionId !== "" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#eef5fc] px-4 py-3 text-sm text-slate-700">
            {referenceTotal === null ? (
              <span>Belum ada data periode sebelumnya untuk fungsi ini.</span>
            ) : (
              <span>
                Acuan {referenceName}: <strong className="tabular-nums text-[#004281]">{referenceTotal} risiko</strong>
              </span>
            )}
            {referenceFn && referenceFn.reference_risks.length > 0 && (
              <button type="button" onClick={() => setShowReference(true)} className="text-xs font-semibold text-[#005baa] hover:underline">
                Lihat daftar
              </button>
            )}
          </div>
        )}

        <fieldset>
          <legend className="text-xs font-semibold text-slate-700">Ada risiko baru atau berubah dibanding {referenceName}?</legend>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
            <label className={radioCard(hasChanges === false)}>
              <input type="radio" name="has_changes" checked={hasChanges === false} onChange={() => setHasChanges(false)} className="accent-[#005baa]" />
              Tidak, masih sama
            </label>
            <label className={radioCard(hasChanges === true)}>
              <input type="radio" name="has_changes" checked={hasChanges === true} onChange={() => setHasChanges(true)} className="accent-[#005baa]" />
              Ya, ada perubahan
            </label>
          </div>
          <FieldError message={errors.has_risk_changes} />
        </fieldset>

        {hasChanges && (
          <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
            <fieldset>
              <legend className="text-xs font-semibold text-slate-700">Jenis perubahan</legend>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["new_only", "Risiko baru"],
                    ["modified_only", "Perubahan risiko"],
                    ["both", "Keduanya"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className={radioCard(changeType === value)}>
                    <input type="radio" name="change_type" checked={changeType === value} onChange={() => setChangeType(value)} className="accent-[#005baa]" />
                    {label}
                  </label>
                ))}
              </div>
              <FieldError message={errors.change_type} />
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              {(changeType === "new_only" || changeType === "both") && (
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah risiko baru
                  <input type="number" min={1} value={newCount} onChange={(e) => setNewCount(e.target.value)} className={`mt-1 ${inputClass}`} />
                  <FieldError message={errors.new_risk_count} />
                </label>
              )}
              {(changeType === "modified_only" || changeType === "both") && (
                <label className="block text-xs font-semibold text-slate-700">
                  Jumlah risiko berubah
                  <input type="number" min={1} value={modifiedCount} onChange={(e) => setModifiedCount(e.target.value)} className={`mt-1 ${inputClass}`} />
                  <FieldError message={errors.modified_risk_count} />
                </label>
              )}
            </div>
            {exceeds && (
              <p className="flex items-start gap-1.5 text-xs font-medium text-amber-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Risiko baru + berubah ({nNew + nMod}) melebihi jumlah risiko ({total}). Periksa kembali angkanya.
              </p>
            )}
            <label className="block text-xs font-semibold text-slate-700">
              Ringkasan perubahan (opsional)
              <textarea rows={2} maxLength={2000} value={changeSummary} onChange={(e) => setChangeSummary(e.target.value)} className={`mt-1 ${inputClass}`} />
            </label>
          </div>
        )}

        <label className="block text-xs font-semibold text-slate-700 sm:max-w-xs">
          Jumlah risiko sekarang
          <input
            type="number"
            min={0}
            max={1000}
            value={totalRisks}
            readOnly={lockedTotal}
            onChange={(e) => {
              setTotalTyped(true);
              setTotalRisks(e.target.value);
            }}
            className={`mt-1 ${inputClass} ${lockedTotal ? "bg-slate-100" : ""}`}
          />
          <FieldError message={errors.total_risks} />
        </label>
        {lockedTotal && <p className="-mt-3 text-xs text-slate-600">Sama dengan {referenceName}, karena tidak ada perubahan.</p>}
        {!lockedTotal && difference !== 0 && (
          <p className="-mt-3 text-xs text-amber-800">
            Acuan {referenceTotal}
            {nNew > 0 && ` ditambah ${nNew} baru`} seharusnya {suggested}.{" "}
            {difference < 0 ? "Kalau ada risiko yang dihapus, tulis di ringkasan perubahan." : "Periksa lagi jumlah risiko barunya."}
          </p>
        )}

        <label className="block text-xs font-semibold text-slate-700">
          Link data dukung (Google Drive) <span className="text-red-500">*</span>
          <input
            type="url"
            value={driveLink}
            onChange={(e) => setDriveLink(e.target.value)}
            placeholder="https://drive.google.com/drive/folders/..."
            className={`mt-1 ${inputClass}`}
          />
          {driveLooksExternal && !errors.supporting_drive_link && (
            <p className="mt-1 text-xs font-normal text-amber-700">Link ini bukan Google Drive. Pastikan foldernya bisa diakses tim MR.</p>
          )}
          <FieldError message={errors.supporting_drive_link} />
        </label>

        <div className="space-y-3 rounded-xl border border-slate-200 p-3">
          <div>
            <p className="text-xs font-semibold text-slate-700">
              Notulensi rapat <span className="text-red-500">*</span>
            </p>
            <p className="text-xs text-slate-500">Isi minimal salah satu: teks, link, atau unggah berkas (PDF/DOCX/JPG/PNG, maks. {MAX_FILE_MB} MB).</p>
          </div>
          <textarea
            rows={3}
            maxLength={20000}
            value={notulensiText}
            onChange={(e) => setNotulensiText(e.target.value)}
            placeholder="Ringkasan hasil rapat pembahasan risiko..."
            className={inputClass}
          />
          <input type="url" value={notulensiLink} onChange={(e) => setNotulensiLink(e.target.value)} placeholder="Link notulensi (opsional)" className={inputClass} />
          <FieldError message={errors.notulensi_link} />
          {target?.notulensi_file && !file && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <Paperclip className="h-3.5 w-3.5" />
              <span className={removeFile ? "line-through" : ""}>{target.notulensi_file.original_name}</span>
              <input type="checkbox" checked={removeFile} onChange={(e) => setRemoveFile(e.target.checked)} className="ml-2 accent-red-600" />
              Hapus berkas
            </label>
          )}
          <input
            type="file"
            accept={ACCEPTED_FILES}
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
          />
          <FieldError message={errors.notulensi_file} />
          <FieldError message={errors.notulensi} />
        </div>

        <p className="flex items-start gap-1.5 text-xs text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#005baa]" />
          Nama Anda tercatat sebagai penginput laporan ini.
        </p>
      </div>
    </Modal>
  );
}

function VerifyModal({ item, onClose, onSaved }: { item: ManrisProposalItem; onClose: () => void; onSaved: () => void }) {
  const [status, setStatus] = useState<ManrisVerificationStatus>(item.verification_status === "pending" ? "verified" : item.verification_status);
  const [notes, setNotes] = useState(item.verification_notes ?? "");
  const confirmAction = useConfirm();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const ok = await confirmAction({
      action: "status",
      entity: "status Usulan Manris",
      title: "Simpan status?",
      details: [
        { label: "Fungsi", value: item.function_name },
        { label: "Periode", value: item.period_name },
        { label: "Status baru", value: MANRIS_VERIFICATION_LABELS[status] ?? status },
      ],
      confirmLabel: "Ya, simpan",
    });
    if (!ok) return;
    setSaving(true);
    setErrors({});
    setError(null);
    try {
      await simanrisApi.verifyManrisProposal(item.id, status, notes);
      onSaved();
    } catch (err) {
      setErrors(extractFieldErrors(err));
      setError(extractApiErrorMessage(err, "Gagal memperbarui status."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Ubah status Usulan Manris"
      subtitle={`${item.function_name} · ${item.period_name ?? ""}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Batal
          </button>
          <button type="button" onClick={() => void submit()} disabled={saving || (status === "revision" && !notes.trim())} className={primaryButton}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Simpan
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
        <label className="block text-xs font-semibold text-slate-700">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value as ManrisVerificationStatus)} className={`mt-1 ${inputClass}`}>
            {(Object.keys(MANRIS_VERIFICATION_LABELS) as ManrisVerificationStatus[]).map((s) => (
              <option key={s} value={s}>
                {MANRIS_VERIFICATION_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold text-slate-700">
          Catatan {status === "revision" ? <span className="text-red-500">* (wajib bila perlu perbaikan)</span> : "(opsional)"}
          <textarea rows={3} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} className={`mt-1 ${inputClass}`} />
          <FieldError message={errors.verification_notes} />
        </label>
      </div>
    </Modal>
  );
}

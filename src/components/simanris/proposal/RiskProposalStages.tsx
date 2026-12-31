"use client";

import { useState, type ReactNode } from "react";
import { Check, Clock, ExternalLink, RotateCcw } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useConfirm } from "../shared/ConfirmDialog";
import { useUnsavedChanges } from "../shared/useUnsavedChanges";
import type { RiskProposalApproval, RiskProposalItem, RiskProposalStatus } from "../types";
import { FieldError, Modal, extractFieldErrors, formatDateWita, inputClass, primaryButton, secondaryButton } from "./shared";

export const RISK_PROPOSAL_STATUS_STYLES: Record<RiskProposalStatus, string> = {
  submitted: "bg-slate-100 text-slate-700",
  revision: "bg-amber-100 text-amber-800",
  forwarded: "bg-[#eef5fc] text-[#004281]",
  pending: "bg-amber-50 text-amber-700",
  endorsed: "bg-green-100 text-green-800",
  approved: "bg-[#005baa] text-white",
  managed: "bg-[#eef5fc] text-[#004281]",
  rejected: "bg-red-100 text-red-700",
  accepted: "bg-slate-100 text-slate-600",
  reviewed: "bg-slate-100 text-slate-600",
};

export function RiskProposalCard({ item, actions }: { item: RiskProposalItem; actions: ReactNode }) {
  const hasDraft = item.draft_risk_description !== null;
  const changed = hasDraft && (item.draft_risk_description !== item.risk_description || item.draft_cause !== item.cause_or_reason);

  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${RISK_PROPOSAL_STATUS_STYLES[item.status]}`}>{item.status_label}</span>
          <span className="text-xs font-semibold text-slate-600">{item.function_name}</span>
          {item.proposal_type_label && (
            <span className="rounded-full bg-[#eef5fc] px-2.5 py-0.5 text-xs font-semibold text-[#004281]">{item.proposal_type_label}</span>
          )}
          {item.is_mine && <span className="text-xs text-slate-500">Usulan saya</span>}
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>

      <OldRisk item={item} />

      <dl className="mt-3 grid gap-3 md:grid-cols-3">
        <Field label="Risiko" strong>{item.draft_risk_description ?? item.risk_description}</Field>
        <Field label="Penyebab">{item.draft_cause ?? item.cause_or_reason}</Field>
        <Field label="Dampak">{item.potential_impact || "-"}</Field>
        {item.objective && <Field label="Sasaran">{item.objective}</Field>}
        {item.business_process && <Field label="Proses bisnis">{item.business_process}</Field>}
        {(item.risk_category_name || item.risk_source) && (
          <Field label="Kategori dan sumber">{[item.risk_category_name, item.risk_source].filter(Boolean).join(", ")}</Field>
        )}
        {item.related_issue && <Field label="Isu terkait">{item.related_issue}</Field>}
        {item.treatment && <Field label="Upaya">{item.treatment}</Field>}
        {item.target_date && <Field label="Target waktu">{formatDateWita(item.target_date)}</Field>}
        {item.expectation && <Field label="Harapan">{item.expectation}</Field>}
      </dl>

      {item.status === "managed" && !item.has_plan && <p className="mt-3 text-xs text-amber-800">Upaya, target waktu, dan harapan belum diisi. Pengisiannya oleh PIC Fungsi di menu Risiko Fungsi.</p>}

      {changed && (
        <details className="mt-3 text-xs text-slate-600">
          <summary className="cursor-pointer font-semibold text-[#005baa]">Lihat tulisan asli pengusul</summary>
          <p className="mt-1.5 whitespace-pre-line">{item.risk_description}</p>
          <p className="mt-1 whitespace-pre-line">Penyebab: {item.cause_or_reason}</p>
        </details>
      )}

      {item.inherent_level !== null && item.residual_level !== null && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          <LevelChip label="Inheren" level={item.inherent_level} min={item.high_level_min} />
          <LevelChip label="Residual" level={item.residual_level} min={item.high_level_min} />
        </div>
      )}

      {item.approvals.length > 0 && <ApprovalList approvals={item.approvals} />}

      {item.review_notes && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span className="font-semibold">Catatan{item.reviewed_by_name ? ` ${item.reviewed_by_name}` : ""}:</span> {item.review_notes}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>
          <span className="font-medium text-slate-700">{item.submitted_by_name}</span>
          {item.submitted_by_function_name ? `, ${item.submitted_by_function_name}` : ""} · {formatDateWita(item.created_at)} · {item.period_name}
        </span>
        <DocLink href={item.supporting_link}>Data dukung</DocLink>
        <DocLink href={item.final_supporting_link}>Data dukung setelah rapat</DocLink>
        <DocLink href={item.minutes_link}>Notulensi</DocLink>
      </div>
    </article>
  );
}

/** Risiko lama yang di-update, supaya bisa dibandingkan dengan uraian terbarunya. */
function OldRisk({ item }: { item: RiskProposalItem }) {
  if (!item.reference_risk_event) return null;
  if (item.proposal_type === "same") {
    return (
      <p className="mt-3 text-xs text-slate-600">
        Diambil dari risiko lama{item.reference_period_name ? `, ${item.reference_period_name}` : ""}
        {item.reference_risk_code ? ` (${item.reference_risk_code})` : ""}, tanpa perubahan.
      </p>
    );
  }
  return (
    <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
      <p className="font-semibold text-slate-500">
        Risiko lama{item.reference_period_name ? `, ${item.reference_period_name}` : ""}
        {item.reference_risk_code ? ` (${item.reference_risk_code})` : ""}
      </p>
      <p className="mt-0.5 whitespace-pre-line text-sm">{item.reference_risk_event}</p>
    </div>
  );
}

function Field({ label, strong = false, children }: { label: string; strong?: boolean; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-slate-500">{label}</dt>
      <dd className={`mt-0.5 whitespace-pre-line text-sm ${strong ? "text-slate-900" : "text-slate-700"}`}>{children}</dd>
    </div>
  );
}

export function DocLink({ href, children }: { href: string | null; children: ReactNode }) {
  // Hanya tautan web biasa; nilai lain (mis. javascript:) tidak pernah dijadikan tautan.
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#005baa] hover:underline">
      {children} <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export function LevelChip({ label, level, min }: { label: string; level: number; min: number }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 tabular-nums ${level >= min ? "bg-red-50 text-red-700" : "bg-slate-100 text-slate-700"}`}>
      {label} {level}
    </span>
  );
}

function ApprovalList({ approvals }: { approvals: RiskProposalApproval[] }) {
  const approved = approvals.filter((a) => a.decision === "approved").length;
  return (
    <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5 text-xs">
      <p className="font-semibold text-slate-700">
        Persetujuan Katim: {approved} dari {approvals.length}
      </p>
      <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1.5">
        {approvals.map((a) => (
          <li key={a.name} className="inline-flex items-center gap-1.5 text-slate-600">
            {a.decision === "approved" && <Check className="h-3.5 w-3.5 text-green-700" />}
            {a.decision === "revision" && <RotateCcw className="h-3.5 w-3.5 text-amber-700" />}
            {a.decision === null && <Clock className="h-3.5 w-3.5 text-slate-400" />}
            <span className="font-medium text-slate-800">{a.is_me ? "Anda" : a.name}</span>
            <span>
              {a.decision === "approved" ? `setuju ${formatDateWita(a.decided_at, true)}` : a.decision === "revision" ? "minta perbaikan" : "belum menjawab"}
              {a.decision && a.is_own_work ? " (juga penyusun atau pengusul)" : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface StageProps {
  target: RiskProposalItem;
  onClose: () => void;
  onSaved: (message: string) => void;
}

/** Simpan lewat konfirmasi; isian tetap ada bila gagal. */
function useStageSubmit({ onClose, onSaved }: Pick<StageProps, "onClose" | "onSaved">) {
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const { confirmLeave } = useUnsavedChanges(dirty);

  return {
    errors,
    error,
    markDirty: () => setDirty(true),
    requestClose: async () => {
      if (await confirmLeave()) onClose();
    },
    run: async (ask: (call: () => Promise<void>) => Promise<boolean>, call: () => Promise<{ message: string }>) => {
      setErrors({});
      setError(null);
      let message = "";
      try {
        const ok = await ask(async () => {
          message = (await call()).message;
        });
        if (ok) onSaved(message);
      } catch (err) {
        setErrors(extractFieldErrors(err));
        setError(extractApiErrorMessage(err, "Gagal menyimpan. Isian Anda masih ada, silakan coba lagi."));
      }
    },
  };
}

const labelClass = "block text-sm font-semibold text-slate-700";
const fieldClass = `mt-1 font-normal ${inputClass}`;

/** Tahap 1 (sebelum rapat): susun draf dan ajukan ke semua Katim fungsi. */
export function ForwardModal({ target, onClose, onSaved }: StageProps) {
  const confirmAction = useConfirm();
  const form = useStageSubmit({ onClose, onSaved });
  const [risk, setRisk] = useState(target.draft_risk_description ?? target.risk_description);
  const [cause, setCause] = useState(target.draft_cause ?? target.cause_or_reason);
  const [link, setLink] = useState(target.supporting_link ?? "");

  const submit = () =>
    form.run(
      (onConfirm) =>
        confirmAction({
          action: "submit",
          title: `Ajukan draf ke Katim ${target.function_name}?`,
          message: "Draf masuk ke daftar semua Katim di fungsi ini dan lanjut setelah semuanya setuju.",
          confirmLabel: "Ya, ajukan",
          onConfirm,
        }),
      () => simanrisApi.forwardRiskProposal(target.id, { draft_risk_description: risk, draft_cause: cause, supporting_link: link }),
    );

  return (
    <Modal
      title={target.status === "revision" ? "Perbaiki Draf" : "Susun Draf"}
      subtitle={`${target.function_name} · diusulkan ${target.submitted_by_name}`}
      onClose={() => void form.requestClose()}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => void form.requestClose()}>Batal</button>
          <button type="button" className={primaryButton} disabled={!risk.trim() || !cause.trim() || !link.trim()} onClick={() => void submit()}>
            Ajukan ke Katim
          </button>
        </>
      }
    >
      <div className="space-y-4" onChange={form.markDirty}>
        {target.status === "revision" && target.review_notes && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <span className="font-semibold">Diminta {target.reviewed_by_name}:</span> {target.review_notes}
          </p>
        )}
        {form.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{form.error}</p>}
        <OldRisk item={target} />
        <label className={labelClass}>
          Uraian risiko
          <textarea rows={3} maxLength={5000} value={risk} onChange={(e) => setRisk(e.target.value)} className={fieldClass} />
          <FieldError message={form.errors.draft_risk_description} />
        </label>
        <label className={labelClass}>
          Penyebab
          <textarea rows={3} maxLength={5000} value={cause} onChange={(e) => setCause(e.target.value)} className={fieldClass} />
          <FieldError message={form.errors.draft_cause} />
        </label>
        <label className={labelClass}>
          Link data dukung
          <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/..." className={fieldClass} />
          <FieldError message={form.errors.supporting_link} />
        </label>
        <p className="text-xs text-slate-500">Tulisan asli pengusul tetap tersimpan.</p>
      </div>
    </Modal>
  );
}

type ScoreKey = "inherent_likelihood" | "inherent_impact" | "residual_likelihood" | "residual_impact";

/** Tahap 2 (sesudah rapat): level dan notulensi. Rencana risiko yang dikelola fungsi diisi di menu Risiko Fungsi. */
export function DecisionModal({ target, onClose, onSaved }: StageProps) {
  const confirmAction = useConfirm();
  const form = useStageSubmit({ onClose, onSaved });
  const [scores, setScores] = useState<Record<ScoreKey, number | null>>({
    inherent_likelihood: target.inherent_likelihood,
    inherent_impact: target.inherent_impact,
    residual_likelihood: target.residual_likelihood,
    residual_impact: target.residual_impact,
  });
  const [minutes, setMinutes] = useState(target.minutes_link ?? "");
  const [support, setSupport] = useState(target.final_supporting_link ?? "");

  const level = (kind: "inherent" | "residual") => target.scoring_matrix?.[`${scores[`${kind}_likelihood`]}x${scores[`${kind}_impact`]}`] ?? null;
  const inherent = level("inherent");
  const residual = level("residual");
  const known = inherent !== null && residual !== null;
  const high = known && Math.max(inherent, residual) >= target.high_level_min;
  const ready = known && minutes.trim() !== "" && support.trim() !== "";

  const submit = () =>
    form.run(
      (onConfirm) =>
        confirmAction({
          action: "submit",
          title: high ? "Simpan sebagai Manris tingkat Balai?" : `Simpan sebagai risiko yang dikelola ${target.function_name}?`,
          message: "Setelah disimpan, data terkunci. Hanya PIC Balai yang dapat mengubah statusnya.",
          details: [
            { label: "Level inheren", value: inherent },
            { label: "Level residual", value: residual },
          ],
          confirmLabel: "Ya, simpan",
          onConfirm,
        }),
      () =>
        simanrisApi.decideRiskProposal(target.id, {
          ...(scores as Record<ScoreKey, number>),
          minutes_link: minutes,
          final_supporting_link: support,
        }),
    );

  const score = (key: ScoreKey, label: string) => (
    <label className={labelClass}>
      {label}
      <select value={scores[key] ?? ""} onChange={(e) => setScores((s) => ({ ...s, [key]: e.target.value ? Number(e.target.value) : null }))} className={fieldClass}>
        <option value="">Pilih</option>
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </select>
      <FieldError message={form.errors[key]} />
    </label>
  );

  return (
    <Modal
      title="Isi Hasil Rapat"
      subtitle={target.draft_risk_description ?? target.risk_description}
      onClose={() => void form.requestClose()}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => void form.requestClose()}>Batal</button>
          <button type="button" className={primaryButton} disabled={!ready} onClick={() => void submit()}>Simpan Hasil Rapat</button>
        </>
      }
    >
      <div className="space-y-5" onChange={form.markDirty}>
        {form.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{form.error}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          {(["inherent", "residual"] as const).map((kind) => {
            const value = kind === "inherent" ? inherent : residual;
            return (
              <fieldset key={kind} className="rounded-xl bg-slate-50 p-4">
                <legend className="sr-only">Risiko {kind === "inherent" ? "inheren" : "residual"}</legend>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-slate-800">{kind === "inherent" ? "Inheren" : "Residual"}</span>
                  <span className={`text-sm font-bold tabular-nums ${value !== null && value >= target.high_level_min ? "text-red-700" : "text-slate-600"}`}>
                    Level {value ?? "-"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {score(`${kind}_likelihood`, "Kemungkinan")}
                  {score(`${kind}_impact`, "Dampak")}
                </div>
              </fieldset>
            );
          })}
        </div>
        {known && (
          <p className={`rounded-xl px-4 py-3 text-sm ${high ? "bg-[#eef5fc] text-[#004281]" : "bg-slate-50 text-slate-700"}`}>
            {high
              ? `Salah satu level mencapai ${target.high_level_min}, jadi risiko ini menjadi Manris tingkat Balai.`
              : `Kedua level di bawah ${target.high_level_min}, jadi risiko ini dikelola fungsi. Upaya, target waktu, dan harapannya diisi setelah ini di menu Risiko Fungsi.`}
          </p>
        )}
        <label className={labelClass}>
          Link notulensi rapat
          <input type="url" value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="https://drive.google.com/..." className={fieldClass} />
          <FieldError message={form.errors.minutes_link} />
        </label>
        <label className={labelClass}>
          Link data dukung setelah rapat
          <input type="url" value={support} onChange={(e) => setSupport(e.target.value)} placeholder="https://drive.google.com/..." className={fieldClass} />
          <FieldError message={form.errors.final_supporting_link} />
        </label>
      </div>
    </Modal>
  );
}

/** PIC Balai: ubah status. Pilihannya dari server, sesuai isi usulan. */
export function StatusModal({ target, onClose, onSaved }: StageProps) {
  const confirmAction = useConfirm();
  const form = useStageSubmit({ onClose, onSaved });
  const [status, setStatus] = useState<RiskProposalStatus | "">("");
  const [reason, setReason] = useState("");
  const label = target.status_options.find((o) => o.value === status)?.label;
  const restart = status === "submitted" || status === "revision";

  const submit = () => {
    if (!status) return;
    void form.run(
      (onConfirm) =>
        confirmAction({
          action: "status",
          title: "Simpan status?",
          details: [
            { label: "Status sekarang", value: target.status_label },
            { label: "Status baru", value: label },
          ],
          message: restart ? "Usulan kembali ke PIC Fungsi dan semua Katim menyetujui ulang." : undefined,
          confirmLabel: "Ya, simpan",
          onConfirm,
        }),
      () => simanrisApi.changeRiskProposalStatus(target.id, status, reason.trim()),
    );
  };

  return (
    <Modal
      title="Ubah Status"
      subtitle={target.draft_risk_description ?? target.risk_description}
      onClose={() => void form.requestClose()}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => void form.requestClose()}>Batal</button>
          <button type="button" className={primaryButton} disabled={!status || !reason.trim()} onClick={submit}>Simpan Status</button>
        </>
      }
    >
      <div className="space-y-4" onChange={form.markDirty}>
        {form.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{form.error}</p>}
        <p className="text-sm text-slate-700">
          Status sekarang: <strong>{target.status_label}</strong>
        </p>
        <label className={labelClass}>
          Status baru
          <select value={status} onChange={(e) => setStatus(e.target.value as RiskProposalStatus | "")} className={fieldClass}>
            <option value="">Pilih status</option>
            {target.status_options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <FieldError message={form.errors.status} />
        </label>
        {restart && <p className="text-xs text-amber-800">Usulan kembali ke PIC Fungsi dan semua Katim menyetujui ulang.</p>}
        <label className={labelClass}>
          Alasan
          <textarea rows={2} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} className={fieldClass} />
          <FieldError message={form.errors.reason} />
        </label>
        <p className="text-xs text-slate-500">Alasan terlihat di kartu usulan. Level risiko tetap ditentukan PIC Fungsi lewat hasil rapat.</p>
      </div>
    </Modal>
  );
}

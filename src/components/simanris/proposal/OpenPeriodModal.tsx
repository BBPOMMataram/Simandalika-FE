"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useConfirm } from "../shared/ConfirmDialog";
import { SUBMISSION_STATE_STYLES, type PeriodItem, type ScheduleType, type SubmissionPeriodItem } from "../types";
import { FieldError, Modal, extractFieldErrors, inputClass, primaryButton, secondaryButton } from "./shared";

const TYPES: { value: ScheduleType; label: string }[] = [
  { value: "risk_proposal", label: "Usulan Risiko" },
  { value: "manris_proposal", label: "Usulan Manris" },
];

interface Dates {
  starts_at: string;
  ends_at: string;
  reason: string;
}
type Schedules<T> = Record<ScheduleType, T>;

const emptyDates = (): Dates => ({ starts_at: "", ends_at: "", reason: "" });
const semesterName = (year: number, semester: number) => `${year} Semester ${semester === 1 ? "I" : "II"}`;
/** ISO dengan offset +08:00 menjadi nilai datetime-local (WITA). */
const toLocalInput = (iso: string) => iso.slice(0, 16);
const isOver = (item: SubmissionPeriodItem | null) => item?.state === "ended" || item?.state === "closed";

/**
 * Buka periode baru sekaligus jadwalnya, atau ubah jadwal periode yang sudah ada (bila `period` diisi).
 * Hanya PIC Balai; server memeriksa period.manage dan submission_period.manage.
 */
export function OpenPeriodModal({
  periods,
  period,
  onClose,
  onSaved,
  onScheduleChanged,
}: {
  periods: PeriodItem[];
  period?: PeriodItem;
  onClose: () => void;
  /** created diisi bila periode baru dibuka. */
  onSaved: (message: string, created?: PeriodItem) => void;
  /** Jadwal berubah tetapi pop-up masih terbuka (ditutup atau dihapus). */
  onScheduleChanged: () => void;
}) {
  // Usulan awal: semester setelah periode terakhir. Daftar periode sudah urut dari yang terbaru.
  const latest = periods[0];
  const [year, setYear] = useState(latest ? (latest.semester === 1 ? latest.year : latest.year + 1) : new Date().getFullYear());
  const [semester, setSemester] = useState<1 | 2>(latest?.semester === 1 ? 2 : 1);
  const [dates, setDates] = useState<Schedules<Dates>>({ risk_proposal: emptyDates(), manris_proposal: emptyDates() });
  const [saved, setSaved] = useState<Schedules<SubmissionPeriodItem | null>>({ risk_proposal: null, manris_proposal: null });
  const [loading, setLoading] = useState(Boolean(period));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const confirmAction = useConfirm();

  const years = Array.from({ length: 6 }, (_, i) => (latest?.year ?? year) + 1 - i);
  const exists = !period && periods.some((p) => p.year === year && p.semester === semester);
  const name = period ? semesterName(period.year, period.semester) : semesterName(year, semester);

  const loadSchedules = useCallback(async () => {
    if (!period) return;
    try {
      const { items } = await simanrisApi.listSubmissionPeriods();
      // Daftar urut dari yang terbaru. Jadwal tanpa periode berlaku untuk semua periode di tahun/semesternya.
      const pick = (type: ScheduleType) =>
        items.find((i) => i.submission_type === type && i.period_id === period.id) ??
        items.find((i) => i.submission_type === type && i.period_id === null && i.year === period.year && (i.semester === null || i.semester === period.semester)) ??
        null;
      const next = { risk_proposal: pick("risk_proposal"), manris_proposal: pick("manris_proposal") };
      const fill = (i: SubmissionPeriodItem | null): Dates => (i ? { starts_at: toLocalInput(i.starts_at), ends_at: toLocalInput(i.ends_at), reason: "" } : emptyDates());
      setSaved(next);
      setDates({ risk_proposal: fill(next.risk_proposal), manris_proposal: fill(next.manris_proposal) });
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat jadwal."));
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void loadSchedules();
  }, [loadSchedules]);

  const isChanged = (type: ScheduleType) => {
    const s = saved[type];
    const d = dates[type];
    return s ? d.starts_at !== toLocalInput(s.starts_at) || d.ends_at !== toLocalInput(s.ends_at) : Boolean(d.starts_at || d.ends_at);
  };
  const changed = TYPES.filter((t) => isChanged(t.value));

  const validate = () => {
    const e: Record<string, string> = {};
    for (const { value } of changed) {
      const d = dates[value];
      if (!d.starts_at) e[`schedules.${value}.starts_at`] = "Tanggal mulai wajib diisi.";
      if (!d.ends_at) e[`schedules.${value}.ends_at`] = "Deadline wajib diisi.";
      else if (d.starts_at && d.ends_at <= d.starts_at) e[`schedules.${value}.ends_at`] = "Deadline harus setelah tanggal mulai.";
      if (isOver(saved[value]) && d.reason.trim().length < 10) e[`schedules.${value}.reason`] = "Tulis alasan buka ulang, minimal 10 karakter.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const details = TYPES.map(({ value, label }) => ({
    label,
    value: dates[value].ends_at ? `${dates[value].starts_at.replace("T", " ")} s.d. ${dates[value].ends_at.replace("T", " ")} WITA` : "Tanpa deadline",
  }));

  const submitNew = async () => {
    const ok = await confirmAction({
      action: "create",
      title: `Buka periode ${name}?`,
      message: "Periode ini akan muncul di pilihan semua pegawai. Data periode lain tidak berubah.",
      details,
      confirmLabel: "Ya, buka",
    });
    if (!ok) return;
    setSaving(true);
    try {
      const schedules = Object.fromEntries(changed.map(({ value }) => [value, { starts_at: dates[value].starts_at, ends_at: dates[value].ends_at }]));
      const created = await simanrisApi.createPeriod({ year, semester, ...(changed.length > 0 ? { schedules } : {}) });
      onSaved(`Periode ${created.period_name} sudah dibuka.`, created);
    } catch (err) {
      const fields = extractFieldErrors(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setError(extractApiErrorMessage(err, "Gagal membuka periode baru."));
    } finally {
      setSaving(false);
    }
  };

  const submitSchedules = async (target: PeriodItem) => {
    const ok = await confirmAction({ action: "update", title: `Simpan jadwal ${name}?`, details, confirmLabel: "Ya, simpan" });
    if (!ok) return;
    setSaving(true);
    const failed: Record<string, string> = {};
    for (const { value, label } of changed) {
      const s = saved[value];
      const d = dates[value];
      const payload = {
        name: s?.name ?? `${label} ${name}`,
        submission_type: value,
        year: s?.year ?? target.year,
        semester: s ? s.semester : target.semester,
        period_id: s ? s.period_id : target.id,
        starts_at: d.starts_at,
        ends_at: d.ends_at,
        notes: s?.notes ?? null,
      };
      try {
        const result = !s
          ? await simanrisApi.createSubmissionPeriod(payload)
          : isOver(s)
            ? await simanrisApi.reopenSubmissionPeriod(s.id, d.ends_at, d.reason.trim())
            : await simanrisApi.updateSubmissionPeriod(s.id, payload);
        // Dicatat supaya percobaan ulang tidak membuat jadwal kedua bila jenis lainnya gagal.
        setSaved((prev) => ({ ...prev, [value]: result }));
      } catch (err) {
        const fields = Object.entries(extractFieldErrors(err));
        if (fields.length === 0) failed[`schedules.${value}.ends_at`] = extractApiErrorMessage(err);
        for (const [field, message] of fields) failed[`schedules.${value}.${field}`] = message;
      }
    }
    setSaving(false);
    if (Object.keys(failed).length === 0) onSaved("Jadwal disimpan.");
    else {
      setErrors(failed);
      onScheduleChanged();
    }
  };

  const submit = async () => {
    setError(null);
    if (!validate()) return;
    await (period ? submitSchedules(period) : submitNew());
  };

  /** Jadwal yang sedang berjalan hanya bisa ditutup; yang belum mulai bisa dihapus. */
  const endSchedule = async (item: SubmissionPeriodItem) => {
    const removing = item.can_delete;
    setError(null);
    try {
      const ok = await confirmAction({
        action: removing ? "delete" : "status",
        title: removing ? `Hapus jadwal ${item.type_label}?` : `Tutup ${item.type_label} sekarang?`,
        message: removing ? "Jadwal ini belum dimulai, jadi aman dihapus." : "Isian baru langsung ditolak walaupun deadline belum lewat. Bisa dibuka ulang dengan alasan.",
        confirmLabel: removing ? "Ya, hapus" : "Ya, tutup",
        onConfirm: async () => {
          if (removing) await simanrisApi.deleteSubmissionPeriod(item.id);
          else await simanrisApi.closeSubmissionPeriod(item.id);
        },
      });
      if (!ok) return;
      await loadSchedules();
      onScheduleChanged();
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal mengubah jadwal."));
    }
  };

  const setDate = (type: ScheduleType, key: keyof Dates, value: string) => {
    setDates((d) => ({ ...d, [type]: { ...d[type], [key]: value } }));
    setErrors((e) => ({ ...e, [`schedules.${type}.${key}`]: "" }));
  };

  return (
    <Modal
      title={period ? "Ubah Jadwal" : "Buka Periode Baru"}
      subtitle={period ? `Periode ${name}` : "Pegawai bisa mengusulkan risiko tanpa menunggu Excel diunggah."}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>Batal</button>
          <button type="button" onClick={() => void submit()} disabled={saving || loading || exists || (Boolean(period) && changed.length === 0)} className={primaryButton}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {period ? "Simpan Jadwal" : "Buka Periode"}
          </button>
        </>
      }
    >
      {!period && (
        <div className="mb-5 grid grid-cols-2 gap-4">
          <label className="text-sm font-semibold text-slate-700">
            Tahun
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`mt-1 ${inputClass}`}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Semester
            <select value={semester} onChange={(e) => setSemester(Number(e.target.value) as 1 | 2)} className={`mt-1 ${inputClass}`}>
              <option value={1}>Semester I</option>
              <option value={2}>Semester II</option>
            </select>
          </label>
          {exists && <p className="col-span-2 text-sm text-amber-700">Periode {name} sudah ada. Pakai &quot;Ubah Jadwal&quot; untuk mengatur deadline-nya.</p>}
        </div>
      )}

      {loading ? (
        <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-[#005baa]" />
      ) : (
        <div className="space-y-5">
          {TYPES.map(({ value, label }) => {
            const item = saved[value];
            const over = isOver(item);
            return (
              <fieldset key={value}>
                <legend className="mb-1.5 flex w-full flex-wrap items-center gap-2 text-sm font-bold text-slate-800">
                  Jadwal {label}
                  {item && <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${SUBMISSION_STATE_STYLES[item.state]}`}>{item.state_label}</span>}
                  {item && !over && (
                    <button type="button" onClick={() => void endSchedule(item)} className="ml-auto text-xs font-semibold text-red-600 hover:underline">
                      {item.can_delete ? "Hapus jadwal" : "Tutup sekarang"}
                    </button>
                  )}
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Mulai
                    <input type="datetime-local" value={dates[value].starts_at} disabled={over} onChange={(e) => setDate(value, "starts_at", e.target.value)} className={`mt-1 ${inputClass} disabled:bg-slate-100 disabled:text-slate-500`} />
                    <FieldError message={errors[`schedules.${value}.starts_at`]} />
                  </label>
                  <label className="text-xs font-semibold text-slate-600">
                    {over ? "Deadline baru" : "Deadline"}
                    <input type="datetime-local" value={dates[value].ends_at} onChange={(e) => setDate(value, "ends_at", e.target.value)} className={`mt-1 ${inputClass}`} />
                    <FieldError message={errors[`schedules.${value}.ends_at`]} />
                  </label>
                </div>
                {over && isChanged(value) && (
                  <label className="mt-3 block text-xs font-semibold text-slate-600">
                    Alasan buka ulang
                    <input value={dates[value].reason} maxLength={1000} onChange={(e) => setDate(value, "reason", e.target.value)} className={`mt-1 ${inputClass}`} />
                    <FieldError message={errors[`schedules.${value}.reason`]} />
                  </label>
                )}
              </fieldset>
            );
          })}
          <p className="text-xs text-slate-500">
            Waktu dalam WITA. Boleh dikosongkan. Kalau diisi, isian di luar tanggal itu ditolak, termasuk isian untuk periode lain.
          </p>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
    </Modal>
  );
}

/** Tombol PIC Balai untuk membuka periode baru dan mengubah jadwal periode yang sedang dipilih. */
export function PeriodButtons({
  periods,
  periodId,
  onSaved,
  onScheduleChanged,
}: {
  periods: PeriodItem[];
  periodId: number | null;
  onSaved: (message: string, created?: PeriodItem) => void;
  onScheduleChanged: () => void;
}) {
  const [mode, setMode] = useState<"new" | "edit" | null>(null);
  const selected = periods.find((p) => p.id === periodId);

  return (
    <>
      <button type="button" onClick={() => setMode("edit")} disabled={!selected} className={secondaryButton}>
        Ubah Jadwal
      </button>
      <button type="button" onClick={() => setMode("new")} disabled={periods.length === 0} className={secondaryButton}>
        Buka Periode Baru
      </button>
      {mode && (
        <OpenPeriodModal
          periods={periods}
          period={mode === "edit" ? selected : undefined}
          onClose={() => setMode(null)}
          onSaved={(message, created) => {
            setMode(null);
            onSaved(message, created);
          }}
          onScheduleChanged={onScheduleChanged}
        />
      )}
    </>
  );
}

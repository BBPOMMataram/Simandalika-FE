"use client";

import { useState } from "react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useConfirm } from "../shared/ConfirmDialog";
import type { PeriodItem } from "../types";
import { Modal, inputClass, primaryButton, secondaryButton } from "./shared";

/** Buka tahun & semester baru untuk usulan risiko tanpa menunggu Excel (PIC Balai; server memeriksa period.manage). */
export function OpenPeriodModal({ periods, onClose, onCreated }: { periods: PeriodItem[]; onClose: () => void; onCreated: (period: PeriodItem) => void }) {
  // Usulan awal: semester setelah periode terakhir. Daftar periode sudah urut dari yang terbaru.
  const latest = periods[0];
  const [year, setYear] = useState(latest ? (latest.semester === 1 ? latest.year : latest.year + 1) : new Date().getFullYear());
  const [semester, setSemester] = useState<1 | 2>(latest?.semester === 1 ? 2 : 1);
  const [error, setError] = useState<string | null>(null);
  const confirmAction = useConfirm();

  const newestYear = (latest?.year ?? year) + 1;
  const years = Array.from({ length: 6 }, (_, i) => newestYear - i);
  const exists = periods.some((p) => p.year === year && p.semester === semester);
  const name = `${year} Semester ${semester === 1 ? "I" : "II"}`;

  const submit = async () => {
    setError(null);
    let created: PeriodItem | null = null;
    try {
      const ok = await confirmAction({
        action: "create",
        title: `Buka periode ${name}?`,
        message: "Periode ini akan muncul di pilihan semua pegawai. Data periode lain tidak berubah.",
        confirmLabel: "Ya, buka",
        onConfirm: async () => {
          created = await simanrisApi.createPeriod({ year, semester });
        },
      });
      if (ok && created) onCreated(created);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal membuka periode baru."));
    }
  };

  return (
    <Modal
      title="Buka Periode Baru"
      subtitle="Pegawai bisa mengusulkan risiko tanpa menunggu Excel diunggah."
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>Batal</button>
          <button type="button" onClick={() => void submit()} disabled={exists} className={primaryButton}>Buka Periode</button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>
      {exists && <p className="mt-3 text-sm text-amber-700">Periode {name} sudah ada.</p>}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
    </Modal>
  );
}

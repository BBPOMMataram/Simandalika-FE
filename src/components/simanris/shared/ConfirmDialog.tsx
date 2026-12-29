"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, Loader2, ShieldQuestion } from "lucide-react";

/**
 * Peringatan reusable sebelum aksi CRUD diproses sistem.
 *
 * Pemakaian:
 *   const confirm = useConfirm();
 *   if (!(await confirm({ action: "delete", entity: "Usulan Manris", target: "Fungsi TU" }))) return;
 *   await simanrisApi.deleteManrisProposal(id);
 *
 * Aksi yang mewajibkan alasan dan/atau perlu tombol terkunci selama diproses:
 *   await confirm({ action: "danger", title: "Tolak usulan?", reason: { label: "Alasan", required: true },
 *                   onConfirm: (alasan) => simanrisApi.tolak(id, alasan) });
 *   Pop-up tetap terbuka sampai onConfirm selesai. Bila gagal, error diteruskan ke pemanggil.
 *
 * Hanya untuk aksi yang mengubah data. Jangan dipakai untuk filter, buka detail, atau unduh Excel.
 * Dua tingkat: biasa (biru) dan berisiko (merah: delete & danger, fokus awal di "Batal").
 * Judul, pesan, dan label tombol punya teks bawaan per jenis aksi; semuanya bisa ditimpa.
 * Bila dipakai di luar <ConfirmProvider>, otomatis jatuh ke window.confirm agar aksi tetap terlindungi.
 */

export type ConfirmAction = "create" | "update" | "delete" | "submit" | "status" | "danger";

export interface ConfirmDetail {
  label: string;
  value: ReactNode;
}

export interface ConfirmOptions {
  /** Jenis aksi; menentukan warna, ikon, dan teks bawaan. */
  action: ConfirmAction;
  /** Nama data yang diproses, mis. "Usulan Manris". */
  entity?: string;
  /** Data spesifik yang terkena, mis. nama fungsi atau judul usulan. */
  target?: string;
  title?: string;
  message?: ReactNode;
  /** Ringkasan isian yang akan diproses (label: nilai). */
  details?: ConfirmDetail[];
  confirmLabel?: string;
  cancelLabel?: string;
  /** Tampilkan catatan "tidak dapat dibatalkan". Bawaan: true untuk delete. */
  irreversible?: boolean;
  /** Kolom alasan di dalam pop-up yang sama (bukan pop-up kedua). */
  reason?: { label: string; placeholder?: string; required?: boolean };
  /** Proses yang dijalankan saat disetujui; tombol terkunci sampai selesai. Menerima isi kolom alasan. */
  onConfirm?: (reason: string) => Promise<unknown>;
}

const isRisky = (action: ConfirmAction) => action === "delete" || action === "danger";

function quoted(target?: string) {
  return target ? ` "${target}"` : "";
}

/** Teks bawaan per aksi. */
export function defaultConfirmText(o: ConfirmOptions): { title: string; message: string; confirmLabel: string } {
  const entity = o.entity ?? "data";
  const t = quoted(o.target);
  switch (o.action) {
    case "create":
      return { title: `Simpan ${entity}?`, message: `${entity}${t} akan disimpan ke sistem. Pastikan isian sudah benar.`, confirmLabel: "Ya, simpan" };
    case "update":
      return { title: `Simpan perubahan ${entity}?`, message: `Data ${entity}${t} akan diganti dengan isian terbaru.`, confirmLabel: "Ya, simpan perubahan" };
    case "submit":
      return { title: `Kirim ${entity}?`, message: `${entity}${t} akan dikirim dan diproses oleh sistem.`, confirmLabel: "Ya, kirim" };
    case "status":
      return { title: `Ubah status ${entity}?`, message: `Status ${entity}${t} akan diperbarui.`, confirmLabel: "Ya, lanjutkan" };
    case "delete":
      return { title: `Hapus ${entity}?`, message: `${entity}${t} akan dihapus dari sistem.`, confirmLabel: "Ya, hapus" };
    case "danger":
    default:
      return { title: "Lanjutkan tindakan ini?", message: `Tindakan pada ${entity}${t} akan diproses.`, confirmLabel: "Ya, lanjutkan" };
  }
}

function toPlainText(o: ConfirmOptions): string {
  const d = defaultConfirmText(o);
  const msg = typeof o.message === "string" ? o.message : d.message;
  return `${o.title ?? d.title}\n\n${msg}`;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** Hook utama. Kembalikan fungsi async yang bernilai true bila pengguna menyetujui. */
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  return useCallback<ConfirmFn>(
    async (options) => {
      if (ctx) return ctx(options);
      if (typeof window === "undefined" || !window.confirm(toPlainText(options))) return false;
      const reason = options.reason ? window.prompt(options.reason.label)?.trim() ?? "" : "";
      if (options.reason?.required && !reason) return false;
      await options.onConfirm?.(reason);
      return true;
    },
    [ctx],
  );
}

/** true selama pop-up konfirmasi terbuka. Dipakai Modal agar tidak ada dua pop-up yang tampil bertumpuk. */
const ConfirmOpenContext = createContext(false);

export function useConfirmOpen(): boolean {
  return useContext(ConfirmOpenContext);
}

type Pending = { options: ConfirmOptions; resolve: (ok: boolean) => void; reject: (err: unknown) => void };

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const pendingRef = useRef<Pending | null>(null);

  const confirm = useCallback<ConfirmFn>((options) => {
    return new Promise<boolean>((resolve, reject) => {
      // Satu dialog dalam satu waktu: dialog lama dianggap dibatalkan.
      pendingRef.current?.resolve(false);
      const next = { options, resolve, reject };
      pendingRef.current = next;
      setPending(next);
    });
  }, []);

  const close = useCallback((ok: boolean) => {
    pendingRef.current?.resolve(ok);
    pendingRef.current = null;
    setPending(null);
  }, []);

  const fail = useCallback((err: unknown) => {
    pendingRef.current?.reject(err);
    pendingRef.current = null;
    setPending(null);
  }, []);

  useEffect(() => () => pendingRef.current?.resolve(false), []);

  return (
    <ConfirmContext.Provider value={confirm}>
      <ConfirmOpenContext.Provider value={pending !== null}>{children}</ConfirmOpenContext.Provider>
      {pending && <ConfirmDialog options={pending.options} onClose={close} onFail={fail} />}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({
  options,
  onClose,
  onFail,
}: {
  options: ConfirmOptions;
  onClose: (ok: boolean) => void;
  onFail: (err: unknown) => void;
}) {
  const defaults = defaultConfirmText(options);
  const risky = isRisky(options.action);
  const irreversible = options.irreversible ?? options.action === "delete";
  const Icon = risky ? AlertTriangle : ShieldQuestion;
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const reasonMissing = Boolean(options.reason?.required) && reason.trim() === "";

  const cancel = useCallback(() => {
    if (!busyRef.current) onClose(false);
  }, [onClose]);

  const accept = async () => {
    if (busyRef.current || reasonMissing) return;
    if (!options.onConfirm) {
      onClose(true);
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      await options.onConfirm(reason.trim());
      onClose(true);
    } catch (err) {
      onFail(err);
    }
  };

  const hasReason = Boolean(options.reason);
  useEffect(() => {
    // Aksi berisiko: fokus awal di "Batal" agar Enter tidak langsung memprosesnya.
    if (hasReason) reasonRef.current?.focus();
    else (risky ? cancelRef : confirmRef).current?.focus();
  }, [hasReason, risky]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        cancel();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [cancel]);

  return (
    <div
      className="glass-overlay fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="simanris-confirm-title"
        aria-describedby="simanris-confirm-message"
        aria-busy={busy}
        className="glass-panel w-full max-w-md rounded-2xl p-6"
      >
        <div className="flex items-start gap-3">
          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${risky ? "text-red-700" : "text-[#005baa]"}`} />
          <div className="min-w-0 flex-1">
            <h2 id="simanris-confirm-title" className="text-base font-bold text-slate-900">
              {options.title ?? defaults.title}
            </h2>
            <div id="simanris-confirm-message" className="mt-1 text-sm leading-relaxed text-slate-600">
              {options.message ?? defaults.message}
              {irreversible && <span className="mt-1 block font-semibold text-red-700">Tindakan ini tidak dapat dibatalkan.</span>}
            </div>
          </div>
        </div>

        {options.details && options.details.length > 0 && (
          <dl className="mt-4 divide-y divide-slate-200/70 rounded-xl bg-slate-50 text-sm">
            {options.details.map((d) => (
              <div key={d.label} className="flex justify-between gap-3 px-4 py-2">
                <dt className="text-slate-500">{d.label}</dt>
                <dd className="text-right font-semibold text-slate-800">{d.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {options.reason && (
          <label className="mt-4 block text-sm font-semibold text-slate-700">
            {options.reason.label} {options.reason.required && <span className="text-red-700">*</span>}
            <textarea
              ref={reasonRef}
              rows={3}
              maxLength={2000}
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
              placeholder={options.reason.placeholder}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-800 focus:border-[#005baa] focus:outline-none focus:ring-2 focus:ring-[#005baa]/20"
            />
          </label>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={cancel}
            disabled={busy}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1 disabled:opacity-50"
          >
            {options.cancelLabel ?? "Batal"}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => void accept()}
            disabled={busy || reasonMissing}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${
              risky ? "bg-red-700 hover:bg-red-800 focus-visible:ring-red-700" : "bg-[#005baa] hover:bg-[#004281] focus-visible:ring-[#005baa]"
            }`}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Memproses…" : options.confirmLabel ?? defaults.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

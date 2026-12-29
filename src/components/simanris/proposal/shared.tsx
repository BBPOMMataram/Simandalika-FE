"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight, Lock, X } from "lucide-react";
import { useConfirmOpen } from "../shared/ConfirmDialog";
import type { SimanrisPagination } from "../types";

export const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#005baa] focus:outline-none focus:ring-2 focus:ring-[#005baa]/20 disabled:bg-slate-100 disabled:text-slate-500";

export const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#005baa] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004281] disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50";

/** Tanggal ISO → "3 Des 2026" (WITA). */
export function formatDateWita(iso: string | null | undefined, withTime = false): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Makassar",
  });
}

/** Ambil pesan validasi per field dari respons 422 Laravel. */
export function extractFieldErrors(err: unknown): Record<string, string> {
  const errors = (err as { response?: { data?: { errors?: Record<string, string[] | string> } } })?.response?.data
    ?.errors;
  if (!errors) return {};
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(errors)) {
    out[key] = Array.isArray(val) ? val[0] : String(val);
  }
  return out;
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-normal text-red-600">{message}</p>;
}

export function ReadOnlyBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Lock className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  // Selama pop-up konfirmasi terbuka, form disembunyikan (isian tetap tersimpan) agar tidak bertumpuk.
  const confirming = useConfirmOpen();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className={`fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:items-center ${confirming ? "invisible" : ""}`} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        className={`relative my-6 w-full ${wide ? "max-w-3xl" : "max-w-xl"} rounded-2xl bg-white shadow-xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Pagination({ pagination, onPage }: { pagination: SimanrisPagination; onPage: (page: number) => void }) {
  if (pagination.last_page <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
      <span>
        Halaman {pagination.current_page} dari {pagination.last_page} · {pagination.total} data
      </span>
      <div className="flex gap-1.5">
        <button
          type="button"
          disabled={pagination.current_page <= 1}
          onClick={() => onPage(pagination.current_page - 1)}
          className={secondaryButton}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled={pagination.current_page >= pagination.last_page}
          onClick={() => onPage(pagination.current_page + 1)}
          className={secondaryButton}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function StatCard({ label, value, tone = "blue" }: { label: string; value: number | string; tone?: "blue" | "amber" | "emerald" | "slate" | "red" }) {
  const tones: Record<string, string> = {
    blue: "text-[#005baa]",
    amber: "text-amber-700",
    emerald: "text-green-700",
    slate: "text-slate-800",
    red: "text-red-700",
  };
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${tones[tone]}`}>{value}</p>
    </div>
  );
}

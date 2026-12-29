"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

/**
 * Pesan singkat setelah aksi selesai (pojok kanan bawah, hilang sendiri).
 *
 *   const toast = useToast();
 *   toast.success("Usulan risiko dihapus.");
 *   toast.error("Gagal menyimpan. Coba lagi.");
 *
 * Kesalahan isian form tetap ditampilkan di dalam form, bukan lewat toast.
 */

type ToastTone = "success" | "error";
type ToastItem = { id: number; tone: ToastTone; text: string };

export interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
}

const MAX_VISIBLE = 3;
const DURATION_MS: Record<ToastTone, number> = { success: 4500, error: 8000 };

const noop: ToastApi = { success: () => undefined, error: () => undefined };
const ToastContext = createContext<ToastApi>(noop);

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((prev) => prev.filter((t) => t.id !== id)), []);

  const push = useCallback((tone: ToastTone, text: string) => {
    const id = nextId.current++;
    setItems((prev) => [...prev, { id, tone, text }].slice(-MAX_VISIBLE));
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (text) => push("success", text), error: (text) => push("error", text) }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:bottom-6">
        {items.map((t) => (
          <ToastCard key={t.id} item={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(item.id), DURATION_MS[item.tone]);
    return () => clearTimeout(timer);
  }, [item.id, item.tone, onDismiss]);

  const Icon = item.tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={item.tone === "error" ? "alert" : "status"}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-white/90 px-4 py-3 backdrop-blur-md text-sm text-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.14)]"
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${item.tone === "success" ? "text-green-700" : "text-red-700"}`} />
      <span className="min-w-0 flex-1">{item.text}</span>
      <button type="button" onClick={() => onDismiss(item.id)} aria-label="Tutup pesan" className="shrink-0 text-slate-400 hover:text-slate-700">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

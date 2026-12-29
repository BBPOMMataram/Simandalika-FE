"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { useConfirmOpen } from "../shared/ConfirmDialog";
import { primaryButton, secondaryButton } from "../proposal/shared";
import type { SimanrisTask } from "../types";

const CHANGED_EVENT = "simanris:tasks-changed";
const DISMISS_KEY = "simanris:tasks-dismissed:";

/** Panggil setelah aksi yang menyelesaikan tugas supaya angka di menu langsung diperbarui. */
export function notifyTasksChanged(): void {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

const TaskContext = createContext<SimanrisTask[]>([]);

/** Jumlah tugas per halaman, untuk angka di sidebar. */
export function useTaskCount(): (href: string) => number {
  const tasks = useContext(TaskContext);
  return useCallback((href) => tasks.reduce((n, t) => (t.href === href ? n + t.count : n), 0), [tasks]);
}

function wasDismissed(key: string): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY + key) === "1";
  } catch {
    return false;
  }
}

/**
 * Tugas milik aktor di ruang kerja aktif: angka di menu dan pop-up "Yang perlu Anda lakukan".
 * Pop-up muncul saat masuk; "Nanti saja" menutupnya sampai sesi browser berikutnya.
 */
export function TaskProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { me, status, needsWorkspace } = useSimanrisActor();
  const confirming = useConfirmOpen();
  const enabled = status === "ready" && !needsWorkspace;
  const dismissKey = `${me?.id ?? ""}:${me?.active_workspace ?? ""}`;

  const [tasks, setTasks] = useState<SimanrisTask[]>([]);
  const [closedKey, setClosedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setTasks([]);
      return;
    }
    let alive = true;
    const load = () => {
      simanrisApi
        .getTasks()
        .then((t) => alive && setTasks(t))
        .catch(() => undefined); // Pengingat bersifat tambahan; kegagalan tidak boleh mengganggu halaman.
    };
    load();
    window.addEventListener(CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(CHANGED_EVENT, load);
    };
  }, [enabled, dismissKey, pathname]);

  const close = useCallback(() => {
    try {
      window.sessionStorage.setItem(DISMISS_KEY + dismissKey, "1");
    } catch {
      // sessionStorage tidak tersedia: cukup ditutup untuk halaman ini.
    }
    setClosedKey(dismissKey);
  }, [dismissKey]);

  // Tidak menyela halaman yang memang sedang dipakai mengerjakan tugasnya.
  const onTaskPage = tasks.some((t) => pathname?.startsWith(t.href));
  const open = enabled && tasks.length > 0 && !onTaskPage && !confirming && closedKey !== dismissKey && !wasDismissed(dismissKey);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const value = useMemo(() => tasks, [tasks]);

  return (
    <TaskContext.Provider value={value}>
      {children}
      {open && (
        <div className="glass-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="presentation" onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-reminder-title"
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-md rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-5">
              <h2 id="task-reminder-title" className="text-base font-bold text-slate-900">Yang perlu Anda lakukan</h2>
              <button type="button" onClick={close} aria-label="Tutup" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="divide-y divide-slate-200 px-5">
              {tasks.map((t, i) => (
                <li key={t.key} className="flex items-center gap-3 py-3">
                  <span className="min-w-7 text-right text-lg font-bold tabular-nums text-[#005baa]">{t.count}</span>
                  <span className="min-w-0 flex-1 text-sm text-slate-700">{t.label}</span>
                  <button
                    type="button"
                    autoFocus={i === 0}
                    aria-label={`Buka: ${t.label}`}
                    onClick={() => {
                      close();
                      router.push(t.href);
                    }}
                    className={primaryButton}
                  >
                    Buka
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex justify-end px-5 pb-5 pt-3">
              <button type="button" onClick={close} className={secondaryButton}>Nanti saja</button>
            </div>
          </div>
        </div>
      )}
    </TaskContext.Provider>
  );
}

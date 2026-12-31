"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useDispatch } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { logout } from "@/features/authSlice";
import type { AppDispatch } from "@/redux/store";
import { clearStoredWorkspace } from "../context/SimanrisActorContext";
import type { SimanrisWorkspace } from "../types";
import { WORKSPACE_INFO, WORKSPACE_LABELS, workspaceHref } from "./WorkspacePicker";

export function useSimanrisLogout() {
  const dispatch = useDispatch<AppDispatch>();
  const [leaving, setLeaving] = useState(false);
  const logoutNow = async () => {
    setLeaving(true);
    await dispatch(logout());
    clearStoredWorkspace();
    window.location.href = "/login?redirectUrl=/simanris/dashboard";
  };
  return { leaving, logoutNow };
}

/**
 * Dropdown "Pilih Aktor" di header sistem. Satu-satunya tempat berganti peran.
 * Pilihannya berupa tautan (bukan tombol) supaya peringatan "Perubahan belum disimpan" ikut bekerja.
 */
export function WorkspaceMenu({
  workspaces,
  active = null,
  children,
  buttonClassName,
  singleNote,
}: {
  workspaces: SimanrisWorkspace[];
  active?: SimanrisWorkspace | null;
  /** Isi tombol pembuka. */
  children: ReactNode;
  buttonClassName: string;
  /** Keterangan bila hanya ada satu peran. */
  singleNote?: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className={buttonClassName}
      >
        {children}
        <ChevronDown aria-hidden className={`ml-1.5 h-4 w-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-2 text-left text-slate-800 shadow-2xl"
          >
            <div className="border-b border-slate-100 px-3 pb-2.5 pt-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Pilih Aktor</p>
              <p className="text-sm text-slate-600">{workspaces.length > 1 || !singleNote ? "Akses peran yang tersedia untuk Anda" : singleNote}</p>
            </div>

            <ul className="space-y-1 py-1.5">
              {workspaces.map((workspace) => {
                const { icon: Icon, badge, desc } = WORKSPACE_INFO[workspace];
                const current = workspace === active;
                const content = (
                  <>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef5fc] text-[#005baa] transition-colors group-hover:bg-[#005baa] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-800 group-hover:text-[#005baa]">{WORKSPACE_LABELS[workspace]}</span>
                        <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${current ? "bg-[#005baa] text-white" : "bg-slate-100 text-slate-600"}`}>
                          {current ? "Sedang dipakai" : badge}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-slate-500">{desc}</span>
                    </span>
                  </>
                );
                return (
                  <li key={workspace}>
                    {current ? (
                      <div aria-current="true" className="flex items-start gap-3 rounded-xl bg-[#eef5fc] px-3 py-2.5">{content}</div>
                    ) : (
                      <Link
                        href={workspaceHref(workspace)}
                        prefetch={false}
                        onClick={() => setOpen(false)}
                        className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#eef5fc]"
                      >
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

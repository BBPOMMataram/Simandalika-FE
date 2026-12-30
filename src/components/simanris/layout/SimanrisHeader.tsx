"use client";

import Link from "next/link";
import { LogOut, Menu, UsersRound } from "lucide-react";
import NotificationBell from "@/components/simandalika/hero/NotificationBell";
import type { SimanrisMe } from "../types";
import { StatusGuideButton } from "./StatusGuide";
import { WorkspaceMenu, useSimanrisLogout } from "./WorkspaceMenu";
import { WORKSPACE_LABELS } from "./WorkspacePicker";

/** Header SIMANRIS: judul halaman di kiri; nama pengguna, pilihan aktor, dan Keluar di kanan. */
export function SimanrisHeader({
  title,
  description,
  onOpenGuide,
  onOpenMenu,
  userName,
  me,
}: {
  title: string;
  description?: string;
  /** Diisi bila halaman ini punya panduan arti status. */
  onOpenGuide?: () => void;
  onOpenMenu: () => void;
  userName: string | null;
  /** null selama izin belum dimuat. */
  me: SimanrisMe | null;
}) {
  const { leaving, logoutNow } = useSimanrisLogout();
  const workspaces = me?.workspaces ?? [];
  const current = me?.active_workspace ?? (workspaces.length === 1 ? workspaces[0] : null);
  // Pimpinan tidak terikat fungsi: jangan tampilkan fungsi dari data pegawai.
  const functionName = me && !me.is_pimpinan ? me.simanris_function_name : null;

  return (
    <header className="simanris-header sticky top-0 z-20 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b border-slate-200 px-3.5 py-3 sm:px-5 lg:min-h-[76px] lg:px-6 xl:flex-nowrap">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:text-[#005baa] lg:hidden"
          aria-label="Buka navigasi SIMANRIS"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-lg font-bold tracking-tight text-slate-800 sm:text-xl">{title}</h1>
            {onOpenGuide && <StatusGuideButton onClick={onOpenGuide} />}
          </div>
          {description && <p className="mt-0.5 hidden text-sm text-slate-500 sm:block">{description}</p>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5 max-sm:w-full">
        {userName && (
          <Link href="/profile" title="Buka profil" className="flex min-w-0 items-center gap-2.5 rounded-xl py-1 pr-2 hover:bg-slate-50 max-sm:flex-1">
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e0edfa] text-sm font-bold text-[#005baa]">
              {userName.trim().charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block max-w-40 truncate text-sm font-semibold text-slate-800">{userName}</span>
              {functionName && <span className="block truncate text-xs text-slate-500">{functionName}</span>}
            </span>
          </Link>
        )}

        <NotificationBell />

        {workspaces.length > 0 && (
          <WorkspaceMenu
            workspaces={workspaces}
            active={current}
            showLogout={false}
            // Peran ditambahkan lewat Kelola User, yang hanya bisa dibuka PIC Balai.
            singleNote={
              me?.is_admin_mr
                ? "Baru ada satu peran. Peran lain bisa ditambahkan di Kelola User."
                : "Akun Anda memegang satu peran. Peran lain ditambahkan oleh PIC Balai."
            }
            buttonClassName="inline-flex h-10 cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:border-[#005baa]/40 hover:text-[#005baa] aria-expanded:border-[#005baa]/40 aria-expanded:bg-[#eef5fc] aria-expanded:text-[#005baa]"
          >
            <UsersRound aria-hidden className="mr-2 h-4 w-4 shrink-0 text-[#005baa]" />
            <span className="whitespace-nowrap">{current ? WORKSPACE_LABELS[current] : "Pilih Aktor"}</span>
          </WorkspaceMenu>
        )}

        {userName && (
          <button
            type="button"
            onClick={() => void logoutNow()}
            disabled={leaving}
            title="Keluar dari akun"
            aria-label="Keluar dari akun"
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
          >
            <LogOut aria-hidden className="h-4 w-4" />
            <span className="max-sm:hidden">{leaving ? "Keluar…" : "Keluar"}</span>
          </button>
        )}
      </div>
    </header>
  );
}

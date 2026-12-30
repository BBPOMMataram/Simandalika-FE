"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileSpreadsheet,
  ClipboardCheck,
  FileText,
  AlertTriangle,
  FileUp,
  ArrowLeft,
  ArrowLeftRight,
  Home,
  User,
  X,
} from "lucide-react";
import type { SimanrisAbility, SimanrisMe } from "../types";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { useTaskCount } from "./TaskReminder";
import { WORKSPACE_LABELS, WORKSPACE_PATH } from "./WorkspacePicker";

interface SidebarSimanrisProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export interface SimanrisPageMeta {
  title: string;
  breadcrumb: string[];
  description: string;
}

export function resolveSimanrisPageMeta(
  pathname: string | null,
): SimanrisPageMeta {
  const path = pathname || "/simanris";

  if (
    path.startsWith("/simanris/data-excel") ||
    path.startsWith("/simanris/upload") ||
    path.startsWith("/simanris/import-history")
  ) {
    return {
      title: "Upload Excel",
      breadcrumb: ["SIMANRIS", "Upload Excel"],
      description:
        "Unggah dan lihat riwayat file risiko per semester.",
    };
  }

  if (
    path.startsWith("/simanris/data-risiko") ||
    path.startsWith("/simanris/risiko")
  ) {
    return {
      title: "Daftar Risiko",
      breadcrumb: ["SIMANRIS", "Daftar Risiko"],
      description:
        "Eksplorasi seluruh data risk register dan tab pendukung dari workbook manajemen risiko BBPOM di Mataram.",
    };
  }

  if (path.startsWith("/simanris/usulan-risiko")) {
    return {
      title: "Usulan Risiko",
      breadcrumb: ["SIMANRIS", "Usulan Risiko"],
      description:
        "Usulkan potensi risiko yang Anda temui di pekerjaan beserta penyebabnya.",
    };
  }

  if (path.startsWith("/simanris/usulan-manris")) {
    return {
      title: "Usulan Manris",
      breadcrumb: ["SIMANRIS", "Usulan Manris"],
      description:
        "Laporan jumlah risiko tiap fungsi, dibandingkan dengan periode sebelumnya.",
    };
  }

  if (path.startsWith("/simanris/entry-pengujian")) {
    return {
      title: "Entry Data Pengujian",
      breadcrumb: ["SIMANRIS", "Entry Data Pengujian"],
      description:
        "Isi hasil pengujian pengendalian untuk risiko tinggi di fungsi Anda.",
    };
  }

  if (path.startsWith("/simanris/survei")) {
    return {
      title: "Survei MR",
      breadcrumb: ["SIMANRIS", "Survei MR"],
      description:
        "Survei pemahaman manajemen risiko, diisi semua pegawai secara anonim.",
    };
  }

  if (path.startsWith(WORKSPACE_PATH)) {
    return {
      title: "Pilih Ruang Kerja",
      breadcrumb: ["SIMANRIS", "Ruang Kerja"],
      description: "Akun Anda memegang lebih dari satu peran. Pilih peran yang ingin dipakai sekarang.",
    };
  }

  if (path.startsWith("/simanris/pengaturan-pic")) {
    return {
      title: "PIC Fungsi & Admin MR",
      breadcrumb: ["SIMANRIS", "Manajemen User & Tim", "PIC Fungsi & Admin MR"],
      description: "PIC per fungsi dan Admin MR.",
    };
  }

  if (path.startsWith("/simanris/kelola-user")) {
    return {
      title: "Kelola User",
      breadcrumb: ["SIMANRIS", "Kelola User"],
      description: "Orang yang memegang peran di SIMANRIS: PIC Balai, PIC Fungsi, dan Katim.",
    };
  }

  if (path.startsWith("/simanris/kelola-tim-manris")) {
    return {
      title: "Kelola Tim Manris",
      breadcrumb: ["SIMANRIS", "Manajemen User & Tim", "Kelola Tim Manris"],
      description: "Nama tim, Katim, anggota, dan fungsi Tim Manris.",
    };
  }

  if (path.startsWith("/simanris/kelola-katim")) {
    return {
      title: "Kelola Katim",
      breadcrumb: ["SIMANRIS", "Manajemen User & Tim", "Kelola Katim"],
      description: "Fungsi penaung dan Katim utama setiap IKSK.",
    };
  }

  if (path.startsWith("/simanris/kelola-tanggal-pengisian")) {
    return {
      title: "Kelola Tanggal Pengisian",
      breadcrumb: ["SIMANRIS", "Pengaturan Pengisian", "Kelola Tanggal Pengisian"],
      description: "Jadwal pengisian Survei MR, Usulan Risiko, dan Usulan Manris (WITA).",
    };
  }

  if (path.startsWith("/simanris/daftar-entry-pengujian")) {
    return {
      title: "Tinjau Pengujian",
      breadcrumb: ["SIMANRIS", "Tinjau Pengujian"],
      description: "Periksa hasil pengujian yang sudah diselesaikan setiap fungsi.",
    };
  }

  if (path === "/simanris/dashboard") {
    return {
      title: "Dashboard",
      breadcrumb: ["SIMANRIS", "Dashboard"],
      description:
        "Ringkasan jumlah, sebaran, dan prioritas risiko BBPOM di Mataram.",
    };
  }

  return {
    title: "Dashboard",
    breadcrumb: ["SIMANRIS", "Dashboard"],
    description:
      "Ringkasan jumlah, sebaran, dan prioritas risiko BBPOM di Mataram.",
  };
}

export interface SimanrisMenuItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact: boolean;
  /** Izin minimum dari /api/simanris/me (lingkup fungsi apa pun). Backend tetap menolak dengan 403. */
  ability: SimanrisAbility;
  /** Kelompok menu di sidebar. Kosong = kelompok utama (tanpa judul). */
  section?: "kelola";
}

/** Judul kelompok menu di sidebar. */
const SECTION_LABELS: Record<NonNullable<SimanrisMenuItem["section"]>, string> = {
  kelola: "Pengelolaan",
};

export type SimanrisActorRole = "pic_balai" | "katim" | "pic_fungsi" | "pimpinan" | "pegawai";

type MenuKey = "dashboard" | "survei" | "usulan-manris" | "usulan-risiko" | "entry-pengujian" | "tinjau-pengujian" | "kelola-user" | "upload-excel";

/** Urutan tampil menu. */
const MENU_ITEMS: Record<MenuKey, SimanrisMenuItem> = {
  dashboard: { href: "/simanris/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true, ability: "dashboard.view" },
  survei: { href: "/simanris/survei", label: "Survei MR", icon: FileText, exact: false, ability: "survey.fill" },
  "usulan-manris": { href: "/simanris/usulan-manris", label: "Usulan Manris", icon: FileUp, exact: false, ability: "manris.view" },
  "usulan-risiko": { href: "/simanris/usulan-risiko", label: "Usulan Risiko", icon: AlertTriangle, exact: false, ability: "proposal.view" },
  "entry-pengujian": { href: "/simanris/entry-pengujian", label: "Entry Data Pengujian", icon: ClipboardCheck, exact: false, ability: "testing.entry" },
  "tinjau-pengujian": { href: "/simanris/daftar-entry-pengujian", label: "Tinjau Pengujian", icon: ClipboardCheck, exact: false, ability: "testing.monitor" },
  "kelola-user": { href: "/simanris/kelola-user", label: "Kelola User", icon: User, exact: false, ability: "user.manage", section: "kelola" },
  "upload-excel": { href: "/simanris/data-excel", label: "Upload Excel", icon: FileSpreadsheet, exact: false, ability: "import.manage", section: "kelola" },
};

/** Menu per aktor sesuai kebutuhan fungsional SIMANRIS. */
const ROLE_MENUS: Record<SimanrisActorRole, MenuKey[]> = {
  // Deadline diatur di menu masing-masing (Survei MR, Usulan Manris, Usulan Risiko).
  pic_balai: ["dashboard", "survei", "kelola-user", "usulan-manris", "usulan-risiko", "tinjau-pengujian", "upload-excel"],
  katim: ["dashboard", "survei", "usulan-manris", "usulan-risiko"],
  pic_fungsi: ["dashboard", "survei", "entry-pengujian", "usulan-risiko"],
  pegawai: ["dashboard", "survei", "usulan-risiko"],
  // Hanya melihat: tombol aksi tidak muncul dan ditolak server.
  pimpinan: ["dashboard", "survei", "usulan-manris", "usulan-risiko", "tinjau-pengujian"],
};

/**
 * Peran aktor dari /me. PIC Balai ditunjuk lewat Kelola User, atau Superadmin.
 * Akun berperan ganda: /me hanya memuat peran ruang kerja yang dipilih, jadi menunya mengikuti pilihan itu.
 */
export function simanrisRoles(me: SimanrisMe | null): SimanrisActorRole[] {
  if (!me) return [];
  const roles: SimanrisActorRole[] = [];
  if (me.is_admin_mr || me.is_superadmin) roles.push("pic_balai");
  if (me.is_katim) roles.push("katim");
  if (me.is_tim_manris) roles.push("pic_fungsi");
  if (me.is_pimpinan) roles.push("pimpinan");
  if (roles.length === 0) roles.push("pegawai");
  return roles;
}

export function simanrisMenuFor(me: SimanrisMe | null): SimanrisMenuItem[] {
  if (!me) return [];
  // Ruang kerja belum dipilih: menu belum ditampilkan.
  if ((me.workspaces?.length ?? 0) > 1 && !me.active_workspace) return [];
  const keys = new Set<MenuKey>();
  simanrisRoles(me).forEach((r) => ROLE_MENUS[r].forEach((k) => keys.add(k)));
  return (Object.keys(MENU_ITEMS) as MenuKey[])
    .filter((k) => keys.has(k))
    .map((k) => MENU_ITEMS[k])
    .filter((item) => me.permissions.includes(item.ability));
}

/** Keterangan halaman untuk Pimpinan, yang hanya melihat. */
const PIMPINAN_DESCRIPTIONS: Record<string, string> = {
  "/simanris/usulan-risiko": "Lihat usulan risiko semua fungsi dan perkembangannya.",
  "/simanris/daftar-entry-pengujian": "Lihat hasil pengujian semua fungsi.",
};

export function pimpinanDescription(me: SimanrisMe | null, path: string | null): string | undefined {
  return me?.is_pimpinan && !me.is_admin_mr && !me.is_superadmin && path ? PIMPINAN_DESCRIPTIONS[path] : undefined;
}

/** Halaman tambahan yang termasuk menu tertentu (sub-halaman). */
const SUB_ROUTES: Record<string, string[]> = {
  "/simanris/data-excel": ["/simanris/upload", "/simanris/import-history"],
};

/** Apakah path ini termasuk menu aktor (dipakai untuk menutup akses halaman lewat URL). */
export function isSimanrisPathAllowed(me: SimanrisMe | null, path: string | null): boolean {
  if (!me || !path) return false;
  return simanrisMenuFor(me).some((item) => {
    const prefixes = [item.href, ...(SUB_ROUTES[item.href] ?? [])];
    return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
  });
}

export default function SidebarSimanris({
  mobileOpen = false,
  onCloseMobile,
}: SidebarSimanrisProps) {
  const pathname = usePathname();
  const { me, canSwitchWorkspace } = useSimanrisActor();
  const menuItems = simanrisMenuFor(me);
  const taskCount = useTaskCount();

  const isItemActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    if (href === "/simanris/data-excel") {
      return (
        pathname === href ||
        pathname?.startsWith(`${href}/`) ||
        pathname?.startsWith("/simanris/upload") ||
        pathname?.startsWith("/simanris/import-history")
      );
    }
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  // Kelompokkan menu: kelompok utama tanpa judul, lalu kelompok berjudul (mis. "Pengelolaan").
  const sections: { key: string; label: string | null; items: SimanrisMenuItem[] }[] = [];
  menuItems.forEach((item) => {
    const key = item.section ?? "utama";
    let section = sections.find((s) => s.key === key);
    if (!section) {
      section = { key, label: item.section ? SECTION_LABELS[item.section] : null, items: [] };
      sections.push(section);
    }
    section.items.push(item);
  });

  const navContent = (
    <div className="flex h-full flex-col px-4 py-6 text-slate-700">
      <div className="flex shrink-0 items-center justify-between px-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-100">
            <Image
              src="/assets/images/bpom_without_label.webp"
              alt="Logo BBPOM di Mataram"
              width={28}
              height={28}
              className="h-full w-auto object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold uppercase leading-tight tracking-wide text-slate-800">
              SIMANRIS
            </h1>
            <p className="truncate text-xs font-medium text-slate-400">
              BBPOM di Mataram
            </p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mx-3 my-6 h-px shrink-0 bg-linear-to-r from-transparent via-slate-300 to-transparent" />

      {canSwitchWorkspace && me?.active_workspace && (
        <Link
          href={WORKSPACE_PATH}
          onClick={onCloseMobile}
          className="-mt-2 mb-5 flex shrink-0 items-center justify-between gap-2 rounded-2xl bg-[#eef5fc] px-4 py-2.5 transition-colors hover:bg-[#e0edfa]"
        >
          <span className="min-w-0">
            <span className="block text-xs text-slate-500">Ruang kerja</span>
            <span className="block truncate text-sm font-bold text-[#004281]">{WORKSPACE_LABELS[me.active_workspace]}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#005baa]">
            <ArrowLeftRight className="h-3.5 w-3.5" /> Ganti
          </span>
        </Link>
      )}

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-4">
        {sections.map((section) => (
          <div key={section.key} className={section.label ? "mt-6" : undefined}>
            {section.label && (
              <p className="mb-3 px-4 text-xs font-bold uppercase tracking-wide text-slate-700">
                {section.label}
              </p>
            )}
            <nav className="space-y-1.5" aria-label={section.label ?? "Menu utama"}>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.href, item.exact);
                const tasks = taskCount(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-current={active ? "page" : undefined}
                    className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold transition-all ${
                      active
                        ? "bg-white text-slate-800 shadow-[0_4px_12px_rgba(15,23,42,0.06)]"
                        : "text-slate-400 hover:bg-white/70 hover:text-slate-700"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        active
                          ? "bg-[#005baa] text-white shadow-sm shadow-[#005baa]/30"
                          : "bg-white text-[#005baa] shadow-[0_3px_6px_rgba(15,23,42,0.05)] group-hover:bg-[#005baa] group-hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {tasks > 0 && (
                      <span className="shrink-0 rounded-full bg-[#005baa] px-2 py-0.5 text-xs font-semibold tabular-nums text-white">
                        {tasks}
                        <span className="sr-only"> perlu dikerjakan</span>
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="relative mt-4 shrink-0 overflow-hidden rounded-2xl bg-[#005baa] p-4 text-white shadow-lg shadow-[#005baa]/25">
        {/* Hiasan lingkaran tipis seperti kartu bantuan pada desain acuan. */}
        <span aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border border-white/15" />
        <span aria-hidden className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full border border-white/10" />
        <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#005baa] shadow-sm">
          <Home className="h-4 w-4" />
        </span>
        <p className="relative mt-5 text-sm font-bold">Portal Percepat</p>
        <p className="relative text-xs text-blue-100">Kembali ke halaman utama portal.</p>
        <Link
          href="/"
          onClick={onCloseMobile}
          className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-bold uppercase tracking-wide text-slate-800 transition-colors hover:bg-blue-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Portal
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="glass-sidebar hidden border-r border-slate-200/70 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 xl:w-72">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
          />
          <aside className="glass-drawer relative z-10 w-72 max-w-[85vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, PanelLeft, Sun } from "lucide-react";
import { User } from "@/types/auth";
import dayjs from "@/utils/dayjs";
import NotificationBell from "@/components/simandalika/hero/NotificationBell";
import UserProfileDropdown from "@/components/common/UserProfileDropdown";
import { useDarkMode } from "@/hooks/useDarkMode";

function getJabatanLabel(user: User | null): string {
    if (!user) return "";
    if (user.employee?.jabatan) return user.employee.jabatan;
    if (user.employee?.group_jabatan?.name) return user.employee.group_jabatan.name;
    if (user.student) return "Mahasiswa PKL";
    return user.role?.name || user.role?.level || "";
}

export default function HeaderUserArea({
    user,
    callName,
    sidebarCollapsed = false,
    onToggleSidebar,
    toggleButtonClassName = "hidden md:inline-flex",
}: {
    user: User | null;
    callName: string;
    sidebarCollapsed?: boolean;
    onToggleSidebar?: () => void;
    toggleButtonClassName?: string;
}) {
    const pathname = usePathname();
    const jabatan = getJabatanLabel(user);
    const { isDark, toggleDarkMode } = useDarkMode();

    return (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#16202e]/95 backdrop-blur-md shadow-xs border-b border-slate-200/80 dark:border-[#29384d] shrink-0 transition-colors">
            <div className="h-[2px] w-full bpom-gradient-flow" />
            <div className="flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {onToggleSidebar && (
                    <button
                        type="button"
                        onClick={onToggleSidebar}
                        aria-label={sidebarCollapsed ? "Buka sidebar" : "Tutup sidebar"}
                        aria-expanded={!sidebarCollapsed}
                        className={`${toggleButtonClassName} shrink-0 h-9 w-9 items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition cursor-pointer`}
                    >
                        <PanelLeft className="h-[19px] w-[19px]" strokeWidth={1.8} />
                    </button>
                )}

                {/* Logo BPOM di mobile (karena sidebar kiri pindah ke bottom bar) */}
                <Link
                    href="/"
                    title="Kembali ke Halaman Utama"
                    className="md:hidden shrink-0 flex items-center justify-center rounded-xl p-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                    <Image
                        src="/assets/images/bpom.webp"
                        alt="Icon BPOM"
                        width={32}
                        height={32}
                        priority
                        className="w-8 h-auto"
                    />
                </Link>

                <div className="min-w-0 flex-1">
                    <h2 className="text-sm sm:text-base md:text-lg font-bold text-gray-800 dark:text-slate-100 truncate leading-tight">
                        {(() => {
                            const hour = dayjs().hour();
                            const greeting =
                                hour < 12 ? "Selamat pagi" :
                                    hour < 15 ? "Selamat siang" :
                                        hour < 18 ? "Selamat sore" :
                                            "Selamat malam";
                            const fullName = `${user?.employee?.gelar_depan ? user?.employee?.gelar_depan + ". " : ""}${user?.name || ""}${user?.employee?.gelar_belakang ? ", " + user?.employee?.gelar_belakang : ""}`;
                            return `${greeting}, ${callName || fullName}`;
                        })()}
                    </h2>
                    <p className="text-[11px] sm:text-xs font-medium text-gray-500 dark:text-slate-400 truncate mt-0.5">
                        {jabatan || "-"}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <button
                    type="button"
                    onClick={toggleDarkMode}
                    aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
                    title={isDark ? "Mode Terang" : "Mode Gelap"}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/90 dark:border-[#2e4057] bg-white dark:bg-[#1b2738] text-slate-600 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-[#223247] hover:border-blue-300 dark:hover:border-emerald-500/40 transition cursor-pointer"
                >
                    {isDark ? (
                        <Sun key="sun" className="bpom-theme-icon h-[18px] w-[18px] text-amber-300" />
                    ) : (
                        <Moon key="moon" className="bpom-theme-icon h-[18px] w-[18px] text-[#004281]" />
                    )}
                </button>
                <Link
                    href="/settings"
                    title="Pengaturan"
                    aria-label="Pengaturan"
                    className={`md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
                        pathname === "/settings"
                            ? "border-[#005baa] bg-blue-50 dark:bg-sky-500/20 text-[#005baa] dark:text-sky-300"
                            : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    }`}
                >
                    <span className="material-symbols-outlined text-[20px]">settings</span>
                </Link>
                <NotificationBell />
                <UserProfileDropdown user={user} size={36} />
            </div>
            </div>
        </header>
    );
}

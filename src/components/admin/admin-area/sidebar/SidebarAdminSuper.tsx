"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";

export default function SidebarAdminSuper({ collapsed = false }: { collapsed?: boolean }) {
    const pathname = usePathname();
    const { user } = useSelector((state: RootState) => state.auth);
    const isSuperadmin = user?.role?.level === "superadmin";

    const isActive = (path: string) =>
        pathname === path
            ? "bg-bpom-blue text-gray-100 dark:bg-gradient-to-r dark:from-[#004281] dark:to-[#046c60] dark:text-white dark:ring-1 dark:ring-emerald-400/30 shadow-xs"
            : "text-slate-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-[#1e2c3e] hover:text-black dark:hover:text-white";

    // Urut alfabetis (A-Z): Dashboard, Data Aplikasi, Data User, Dev Report, Forum, Kunjungan, Laporan Eror, Log Auth, Notifikasi, Profil (+ Pengaturan di bawah)
    const menuItems = [
        { href: "/admin/super", icon: "apps", label: "Dashboard", tip: "Dashboard Admin", superOnly: false },
        { href: "/admin/super/sites", icon: "web", label: "Data Aplikasi", tip: "Data Aplikasi (Sites)", superOnly: true },
        { href: "/admin/super/users", icon: "supervised_user_circle", label: "Data User", tip: "Data User", superOnly: false },
        { href: "/admin/super/report", icon: "code", label: "Dev Report", tip: "Laporan Commit GitHub", superOnly: true },
        { href: "/admin/super/forum", icon: "forum", label: "Forum", tip: "Moderasi & Audit Forum", superOnly: true },
        { href: "/admin/super/activity", icon: "bar_chart", label: "Kunjungan", tip: "Statistik & Kunjungan Modul", superOnly: true },
        { href: "/admin/super/error-reports", icon: "report_gmailerrorred", label: "Laporan Eror", tip: "Laporan Eror", superOnly: true },
        { href: "/admin/super/auth-logs", icon: "history", label: "Log Auth", tip: "Log Auth", superOnly: true },
        { href: "/admin/super/notifikasi", icon: "notifications", label: "Notifikasi", tip: "Notifikasi Telegram", superOnly: false },
        { href: "/admin/super/profile", icon: "account_circle", label: "Profil", tip: "Profil", superOnly: false },
    ]
        .filter((item) => !item.superOnly || isSuperadmin)
        .sort((a, b) => a.label.localeCompare(b.label, "id"));

    return (
        <aside
            className={`shrink-0 bg-white dark:bg-[#131d2a] border-r border-slate-200/80 dark:border-[#263549] flex flex-col items-center py-3 gap-2 shadow-xl dark:shadow-none px-2.5 transition-all duration-200 ${
                collapsed ? "w-16" : "w-52"
            }`}
        >
            <Link
                href="/"
                title="Kembali ke Halaman Utama"
                className="flex items-center justify-center transition-all duration-300 hover:scale-105 hover:drop-shadow-[0_0_12px_rgba(4,164,81,0.35)] mb-2"
            >
                <Image
                    src="/assets/images/bpom.webp"
                    alt="Icon BPOM"
                    width={100}
                    height={100}
                    priority
                    className={`mx-auto h-auto transition-all duration-200 ${
                        collapsed ? "w-10 p-1" : "w-16 p-2"
                    }`}
                />
            </Link>

            {menuItems.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive(item.href)}`}
                    data-tip={item.tip}
                >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    {!collapsed && <span className="whitespace-nowrap">{item.label}</span>}
                </Link>
            ))}

            <Link
                href="/admin/super/settings"
                className={`mt-auto flex items-center gap-2 p-2 rounded-lg transition-colors ${
                    collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                } ${isActive("/admin/super/settings")}`}
                data-tip="Pengaturan"
            >
                <span className="material-symbols-outlined">settings</span>
                {!collapsed && <span className="whitespace-nowrap">Pengaturan</span>}
            </Link>
        </aside>
    );
}

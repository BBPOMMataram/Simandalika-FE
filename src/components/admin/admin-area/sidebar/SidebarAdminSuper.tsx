"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";

export default function SidebarAdminSuper({
    collapsed = false,
    onToggleCollapse,
}: {
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}) {
    const pathname = usePathname();
    const { user } = useSelector((state: RootState) => state.auth);
    const isSuperadmin = user?.role?.level === "superadmin";

    const isActive = (path: string) =>
        pathname === path
            ? "bg-bpom-blue text-gray-100"
            : "hover:bg-gray-100 hover:text-black";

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
            className={`shrink-0 bg-white flex flex-col items-center py-3 gap-2 shadow-xl px-2.5 transition-all duration-200 ${
                collapsed ? "w-16" : "w-52"
            }`}
        >
            <div
                className={`w-full flex items-center mb-2 ${
                    collapsed ? "flex-col gap-2" : "justify-between px-0.5"
                }`}
            >
                {onToggleCollapse && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
                        aria-expanded={!collapsed}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                    >
                        <PanelLeft className="h-[19px] w-[19px]" strokeWidth={1.8} />
                    </button>
                )}
                <Link
                    href="/"
                    title="Kembali ke Halaman Utama"
                    className="flex items-center justify-center transition-transform hover:scale-105"
                >
                    <Image
                        src="/assets/images/bpom.webp"
                        alt="Icon BPOM"
                        width={100}
                        height={100}
                        priority
                        className={`h-auto transition-all duration-200 ${
                            collapsed ? "w-9 p-0.5" : "w-14 p-1"
                        }`}
                    />
                </Link>
                {!collapsed && onToggleCollapse && (
                    <div className="w-9 shrink-0" aria-hidden="true" />
                )}
            </div>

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

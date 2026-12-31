"use client";
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { RootState } from "@/redux/store";
import api from "@/utils/axios";

export default function Sidebar({ collapsed = false }: { collapsed?: boolean }) {
    const pathname = usePathname();
    const { user } = useSelector((state: RootState) => state.auth);
    const authUrl = process.env.NEXT_PUBLIC_BACKEND_URL_AUTH || "http://localhost:8000";
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchUnreadCount = useCallback(async () => {
        if (!user) return;
        try {
            const res = await api.get(`${authUrl}/api/notifications`);
            setUnreadCount(Number(res.data?.unread_count || 0));
        } catch (error) {
            console.error("Gagal memuat jumlah notifikasi:", error);
        }
    }, [user, authUrl]);

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            return;
        }
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        const handleUpdated = () => fetchUnreadCount();
        window.addEventListener("bpom:notifications-updated", handleUpdated);

        return () => {
            clearInterval(interval);
            window.removeEventListener("bpom:notifications-updated", handleUpdated);
        };
    }, [user, fetchUnreadCount]);

    const isRouteActive = (path: string) =>
        pathname === path || pathname.startsWith(`${path}/`);

    const isActive = (path: string) =>
        isRouteActive(path)
            ? "bg-bpom-blue text-gray-100 dark:bg-gradient-to-r dark:from-[#004281] dark:to-[#046c60] dark:text-white dark:ring-1 dark:ring-emerald-400/30 shadow-xs"
            : "text-slate-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-[#1e2c3e] hover:text-black dark:hover:text-white";

    const mobileNavItems = [
        { href: "/dashboard", icon: "dashboard", label: "Beranda" },
        { href: "/forum", icon: "forum", label: "Forum" },
        { href: "/error-reports", icon: "report_gmailerrorred", label: "Lapor" },
        { href: "/notification", icon: "notifications", label: "Notif", badge: unreadCount },
        { href: "/profile", icon: "account_circle", label: "Profil" },
    ];

    return (
        <>
            {/* DESKTOP / TABLET LEFT SIDEBAR */}
            <aside
                className={`hidden md:flex shrink-0 bg-white dark:bg-[#131d2a] border-r border-slate-200/80 dark:border-[#263549] flex-col items-center py-3 gap-4 shadow-xl dark:shadow-none px-2.5 transition-all duration-200 ${
                    collapsed ? "w-16" : "w-52"
                }`}
            >
                <Link
                    href="/"
                    title="Kembali ke Halaman Utama"
                    className="flex items-center justify-center transition-all duration-300 hover:scale-105 hover:drop-shadow-[0_0_12px_rgba(4,164,81,0.35)]"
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

                <Link
                    href={'/dashboard'}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/dashboard')}`}
                    data-tip="Dashboard"
                >
                    <span className="material-symbols-outlined">
                        dashboard
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Dashboard</span>}
                </Link>
                <Link
                    href={'/our-apps'}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/our-apps')}`}
                    data-tip="Our Apps"
                >
                    <span className="material-symbols-outlined">
                        apps
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Our Apps</span>}
                </Link>
                <Link
                    href={'/forum'}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/forum')}`}
                    data-tip="Forum"
                >
                    <span className="material-symbols-outlined">
                        forum
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Forum</span>}
                </Link>
                <Link
                    href={'/error-reports'}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/error-reports')}`}
                    data-tip="Lapor Eror"
                >
                    <span className="material-symbols-outlined">
                        report_gmailerrorred
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Lapor Eror</span>}
                </Link>
                <Link
                    href={'/notification'}
                    className={`relative flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/notification')}`}
                    data-tip="Notifikasi"
                >
                    <span className="material-symbols-outlined">
                        notifications
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Notifikasi</span>}
                    {unreadCount > 0 && (
                        <span
                            className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold leading-none ${
                                collapsed ? "absolute -top-1 -right-1" : "ml-auto"
                            }`}
                        >
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </Link>
                <Link
                    href={'/profile'}
                    className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/profile')}`}
                    data-tip="Profil"
                >
                    <span className="material-symbols-outlined">
                        account_circle
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Profil</span>}
                </Link>
                <Link
                    href={'/settings'}
                    className={`mt-auto flex items-center gap-2 p-2 rounded-lg transition-colors ${
                        collapsed ? "justify-center tooltip tooltip-right" : "w-full"
                    } ${isActive('/settings')}`}
                    data-tip="Pengaturan"
                >
                    <span className="material-symbols-outlined">
                        settings
                    </span>
                    {!collapsed && <span className="whitespace-nowrap">Pengaturan</span>}
                </Link>
            </aside>

            {/* MOBILE-FIRST BOTTOM NAVIGATION BAR */}
            <nav
                aria-label="Navigasi Utama Mobile"
                className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-700/90 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.45)] px-1.5 pb-[env(safe-area-inset-bottom)]"
            >
                <div className="grid grid-cols-5 h-16 items-center">
                    {mobileNavItems.map((item) => {
                        const active = isRouteActive(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition ${
                                    active
                                        ? "text-[#005baa] dark:text-sky-400 font-bold"
                                        : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                }`}
                            >
                                <span
                                    className={`relative flex items-center justify-center rounded-full px-3 py-0.5 transition ${
                                        active ? "bg-blue-50 dark:bg-sky-500/20" : ""
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-[21px]">
                                        {item.icon}
                                    </span>
                                    {item.badge && item.badge > 0 ? (
                                        <span className="absolute -top-1 right-0.5 inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold leading-none">
                                            {item.badge > 99 ? "99+" : item.badge}
                                        </span>
                                    ) : null}
                                </span>
                                <span className="text-[10px] leading-tight truncate max-w-full">
                                    {item.label}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}

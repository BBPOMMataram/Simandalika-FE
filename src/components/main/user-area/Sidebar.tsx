"use client";
import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";
import type { RootState } from "@/redux/store";
import api from "@/utils/axios";

export default function Sidebar({
    collapsed = false,
    onToggleCollapse,
}: {
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}) {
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
            ? "bg-bpom-blue text-gray-100"
            : "hover:bg-gray-100 hover:text-black";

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
                className={`hidden md:flex shrink-0 bg-white flex-col items-center py-3 gap-3 shadow-xl px-2.5 transition-all duration-200 ${
                    collapsed ? "w-16" : "w-52"
                }`}
            >
                <div
                    className={`w-full flex items-center mb-1 ${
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
                className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] px-1.5 pb-[env(safe-area-inset-bottom)]"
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
                                        ? "text-[#005baa] font-bold"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                <span
                                    className={`relative flex items-center justify-center rounded-full px-3 py-0.5 transition ${
                                        active ? "bg-blue-50" : ""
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

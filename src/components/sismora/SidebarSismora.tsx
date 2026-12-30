"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SidebarSismora() {
    const pathname = usePathname();

    const isRouteActive = (path: string, exact = false) =>
        exact
            ? pathname === path
            : pathname === path || pathname.startsWith(path + "/");

    const isActive = (path: string, exact = false) =>
        isRouteActive(path, exact)
            ? "bg-bpom-blue text-gray-100"
            : "hover:bg-gray-100 hover:text-black";

    const navItems = [
        { href: "/sismora", icon: "apps", label: "Dashboard", mobileLabel: "Dashboard", exact: true },
        { href: "/sismora/mutasi", icon: "swap_horiz", label: "Mutasi", mobileLabel: "Mutasi", exact: false },
        { href: "/sismora/ruangan", icon: "meeting_room", label: "Ruangan", mobileLabel: "Ruangan", exact: false },
        { href: "/sismora/penanggung-jawab", icon: "badge", label: "Penanggung Jawab", mobileLabel: "PJ Ruangan", exact: false },
    ];

    return (
        <>
            {/* DESKTOP / TABLET LEFT SIDEBAR */}
            <aside className="hidden md:flex md:w-16 lg:w-52 shrink-0 bg-white flex-col items-center py-3 gap-4 shadow-xl px-2">
                <Link href="/" title="Kembali ke Halaman Utama" className="block transition-transform hover:scale-105">
                    <Image src="/assets/images/bpom.webp" alt="Icon BPOM" width={100} height={100} priority className="mx-auto w-16 h-auto p-2" />
                </Link>

                {navItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`flex gap-2 lg:w-full tooltip tooltip-right p-2 rounded-lg ${isActive(item.href, item.exact)}`}
                        data-tip={item.label}
                    >
                        <span className="material-symbols-outlined">
                            {item.icon}
                        </span>
                        <span className="hidden lg:block whitespace-nowrap">{item.label}</span>
                    </Link>
                ))}

                <Link
                    href="/settings"
                    className={`mt-auto flex gap-2 lg:w-full tooltip tooltip-right p-2 rounded-lg ${isActive("/settings")}`}
                    data-tip="Pengaturan"
                >
                    <span className="material-symbols-outlined">
                        settings
                    </span>
                    <span className="hidden lg:block whitespace-nowrap">Pengaturan</span>
                </Link>
            </aside>

            {/* MOBILE BOTTOM NAVIGATION BAR */}
            <nav
                aria-label="Navigasi Utama SISMORA Mobile"
                className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] px-1.5 pb-[env(safe-area-inset-bottom)]"
            >
                <div className="grid grid-cols-4 h-16 items-center">
                    {navItems.map((item) => {
                        const active = isRouteActive(item.href, item.exact);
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
                                </span>
                                <span className="text-[10px] leading-tight truncate max-w-full">
                                    {item.mobileLabel}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </>
    );
}

"use client";
// Khusus dashboard superadmin, terpisah dari main/user-area/our-apps/DashboardApps.tsx: boleh diubah tanpa memengaruhi dashboard user.

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { AppData } from "@/types/app-data";
import type { User } from "@/types/auth";
import { DASHBOARD_APP_COUNT, fetchDashboardApps, pickDashboardApps } from "@/utils/frequentApps";
import { isFullUrl } from "@/utils/siteHelpers";
import CardAppSuper from "./CardAppSuper";

export interface ModuleStats {
    total: number;
    internal: number;
    external: number;
}

/** Satu baris aplikasi di dashboard. Daftar lengkapnya ada di halaman /our-apps. */
export default function OurAppsSuper({
    user,
    onLoadedStats,
}: {
    user: User | null;
    onLoadedStats?: (stats: ModuleStats) => void;
}) {
    const [apps, setApps] = useState<AppData[]>([]);
    const [frequentCount, setFrequentCount] = useState(0);
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

    useEffect(() => {
        let active = true;
        fetchDashboardApps()
            .then(({ apps: all, frequentIds }) => {
                if (!active) return;
                const { picked, frequentCount: count } = pickDashboardApps(all, frequentIds);
                setApps(picked);
                setFrequentCount(count);
                setStatus("ready");
                const external = all.filter((app) => isFullUrl(app.link)).length;
                onLoadedStats?.({ total: all.length, internal: all.length - external, external });
            })
            .catch(() => {
                if (active) setStatus("error");
            });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <section className="rounded-2xl bg-white p-5 shadow md:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-gray-900">Aplikasi</h2>
                    <p className="mt-0.5 text-sm text-gray-500">
                        {frequentCount > 0 ? "Yang paling sering Anda buka." : "Beberapa aplikasi yang bisa Anda buka."}
                    </p>
                </div>
                <Link
                    href="/our-apps"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-[#005baa] transition hover:bg-blue-50"
                >
                    Lihat semua aplikasi
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </div>

            {status === "error" ? (
                <p className="py-6 text-center text-sm text-gray-600">
                    Daftar aplikasi gagal dimuat. Muat ulang halaman untuk mencoba lagi.
                </p>
            ) : (
                // Tetap satu baris: digeser ke samping di layar kecil, 4 kolom di layar lebar
                <div className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-2 pt-1 xl:grid xl:grid-cols-4 xl:overflow-visible">
                    {status === "loading"
                        ? Array.from({ length: DASHBOARD_APP_COUNT }).map((_, i) => (
                              <div key={i} className="h-56 w-64 shrink-0 animate-pulse rounded-2xl bg-gray-100 xl:w-auto" />
                          ))
                        : apps.map((app) => (
                              <div key={app.id} className="w-64 shrink-0 xl:w-auto xl:min-w-0">
                                  <CardAppSuper appData={app} isSuperadmin={user?.role?.level === "superadmin"} />
                              </div>
                          ))}
                </div>
            )}
        </section>
    );
}

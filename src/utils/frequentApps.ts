import api from "@/utils/api";
import type { AppData } from "@/types/app-data";

const AUTH_URL = process.env.NEXT_PUBLIC_BACKEND_URL_AUTH || "http://localhost:8000";

/** Jumlah aplikasi pada baris ringkas di dashboard. */
export const DASHBOARD_APP_COUNT = 4;

function shuffle<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/**
 * Pilih aplikasi untuk dashboard: yang paling sering dibuka user (urutan `frequentIds`) lebih dulu,
 * lalu sisa tempat diisi aplikasi lain secara acak.
 */
export function pickDashboardApps(
    apps: AppData[],
    frequentIds: number[],
    count: number = DASHBOARD_APP_COUNT
): { picked: AppData[]; frequentCount: number } {
    const byId = new Map(apps.map((app) => [app.id, app]));
    const frequent = [...new Set(frequentIds)]
        .map((id) => byId.get(id))
        .filter((app): app is AppData => app !== undefined)
        .slice(0, count);
    const chosen = new Set(frequent.map((app) => app.id));
    const others = shuffle(apps.filter((app) => !chosen.has(app.id)));

    return { picked: [...frequent, ...others].slice(0, count), frequentCount: frequent.length };
}

/** Semua aplikasi aktif + id aplikasi yang sering dibuka user. Riwayat gagal dimuat = dianggap kosong. */
export async function fetchDashboardApps(): Promise<{ apps: AppData[]; frequentIds: number[] }> {
    const [sites, frequent] = await Promise.all([
        api.get(`${AUTH_URL}/api/site`),
        api.get(`${AUTH_URL}/api/site/frequent`).catch(() => null),
    ]);
    const rows: { site_id: number }[] = frequent?.data?.data ?? [];

    return { apps: sites.data?.data ?? [], frequentIds: rows.map((row) => Number(row.site_id)) };
}

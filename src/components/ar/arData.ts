/*
 * arData.ts — ambil isi AR dari backend insidelab-api (GET /api/v1/ar).
 * Kalau backend belum diatur, mati, lambat, atau jawabannya janggal, dipakai arConfig.js (cadangan),
 * jadi halaman /ar tetap jalan seperti biasa.
 */
import arConfig from "./arConfig";

type ArConfig = typeof arConfig;

// Menunggu paling lama sekian ms supaya backend yang lambat tidak menahan halaman.
const BATAS_TUNGGU_MS = 2500;

// Model dan marker hanya boleh dari folder sendiri, bukan dari situs lain.
const asetSendiri = (src: unknown) => typeof src === "string" && src.startsWith("/models/ar/");

function isiValid(config: ArConfig | undefined): config is ArConfig {
    return (
        !!config?.app?.stabil &&
        asetSendiri(config.app.targetSrc) &&
        Array.isArray(config.markers) &&
        config.markers.length > 0 &&
        config.markers.every(
            (m) =>
                !!m?.id &&
                Number.isInteger(m.targetIndex) &&
                asetSendiri(m.model?.src) &&
                Array.isArray(m.diagram?.langkah) &&
                Array.isArray(m.modul),
        )
    );
}

/**
 * Mulai meminta data. Hasilnya fungsi `tunggu()` yang dipanggil setelah library AR selesai dimuat:
 * batas tunggu baru dihitung dari situ, karena sebelum itu halaman memang masih menunggu library.
 */
export function mintaArConfig() {
    const alamat = process.env.NEXT_PUBLIC_BACKEND_URL_INSIDELAB;
    const ac = new AbortController();

    const minta = async (): Promise<ArConfig> => {
        if (!alamat) return arConfig;
        try {
            const res = await fetch(`${alamat.replace(/\/+$/, "")}/api/v1/ar`, { signal: ac.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const { versi, config } = await res.json();
            if (!isiValid(config)) throw new Error("isi data tidak lengkap");
            console.info(`[InsideLab] data dari API, versi ${versi}`);
            return config;
        } catch (e) {
            console.warn("[InsideLab] API tidak bisa dipakai, memakai arConfig.js:", e);
            return arConfig;
        }
    };
    const janji = minta();

    return async function tunggu() {
        const timer = setTimeout(() => ac.abort(new Error("API terlalu lama menjawab")), BATAS_TUNGGU_MS);
        try {
            return await janji;
        } finally {
            clearTimeout(timer);
        }
    };
}

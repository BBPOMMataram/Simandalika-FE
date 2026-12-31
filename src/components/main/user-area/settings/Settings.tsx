"use client";

import { showAlert } from "@/features/alertSlice";
import { getUser } from "@/features/authSlice";
import { AppDispatch } from "@/redux/store";
import { User } from "@/types/auth";
import api from "@/utils/api";
import { CheckCircle2, ExternalLink, RefreshCw, Send, Unlink } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";

export default function Settings({ user }: { user: User | null }) {
    const [isEditing, setIsEditing] = useState(false);
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Telegram Notification State
    const [tgConfigured, setTgConfigured] = useState<boolean>(true);
    const [tgBotUsername, setTgBotUsername] = useState<string | null>(null);
    const [tgConnected, setTgConnected] = useState<boolean>(Boolean(user?.telegram_chat_id));
    const [tgEnabled, setTgEnabled] = useState<boolean>(Boolean(user?.telegram_notif_enabled));
    const [tgUsername, setTgUsername] = useState<string | null>(user?.telegram_username ?? null);
    const [tgDeepLink, setTgDeepLink] = useState<string | null>(null);
    const [tgLoading, setTgLoading] = useState<boolean>(false);
    const [tgPolling, setTgPolling] = useState<boolean>(false);

    const oldPasswordRef = useRef<HTMLInputElement>(null);
    const formUpdatePasswordRef = useRef<HTMLFormElement>(null);

    const dispatch = useDispatch<AppDispatch>();
    const authBaseUrl = process.env.NEXT_PUBLIC_BACKEND_URL_AUTH;

    const loadTelegramStatus = useCallback(async () => {
        if (!authBaseUrl) return;
        try {
            const res = await api.get(`${authBaseUrl}/api/telegram/status`);
            setTgConfigured(Boolean(res.data?.configured));
            setTgBotUsername(res.data?.bot_username ?? null);
            setTgConnected(Boolean(res.data?.connected));
            setTgEnabled(Boolean(res.data?.enabled));
            setTgUsername(res.data?.telegram_username ?? null);
        } catch (err) {
            console.warn("Gagal memuat status Telegram:", err);
        }
    }, [authBaseUrl]);

    useEffect(() => {
        loadTelegramStatus();
    }, [loadTelegramStatus]);

    const checkTelegramConnection = useCallback(async (silent = false) => {
        if (!authBaseUrl) return false;
        if (!silent) setTgLoading(true);
        try {
            const res = await api.post(`${authBaseUrl}/api/telegram/check-connection`);
            const isNowConnected = Boolean(res.data?.connected);
            setTgConnected(isNowConnected);
            setTgEnabled(Boolean(res.data?.enabled));
            setTgUsername(res.data?.telegram_username ?? null);

            if (isNowConnected) {
                setTgPolling(false);
                setTgDeepLink(null);
                await dispatch(getUser());
                dispatch(showAlert({
                    type: "success",
                    message: "Telegram Terhubung",
                    description: "Notifikasi Telegram berhasil diaktifkan pada akun Anda.",
                }));
                return true;
            } else if (!silent) {
                dispatch(showAlert({
                    type: "error",
                    message: "Belum Terhubung",
                    description: "Silakan buka bot Telegram lalu tekan tombol Start terlebih dahulu.",
                }));
            }
        } catch (err: any) {
            if (!silent) {
                const msg = err?.response?.data?.message || "Gagal memeriksa koneksi Telegram.";
                dispatch(showAlert({ type: "error", message: msg, description: msg }));
            }
        } finally {
            if (!silent) setTgLoading(false);
        }
        return false;
    }, [authBaseUrl, dispatch]);

    useEffect(() => {
        if (!tgPolling) return;
        let attempts = 0;
        const maxAttempts = 40; // ~2 menit
        const interval = setInterval(async () => {
            attempts += 1;
            const connected = await checkTelegramConnection(true);
            if (connected || attempts >= maxAttempts) {
                setTgPolling(false);
                clearInterval(interval);
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [tgPolling, checkTelegramConnection]);

    const handleActivateTelegram = async () => {
        if (!authBaseUrl) return;
        setTgLoading(true);
        try {
            const res = await api.post(`${authBaseUrl}/api/telegram/link-token`);
            const link = res.data?.deep_link;
            if (link) {
                setTgDeepLink(link);
                setTgPolling(true);
                window.open(link, "_blank", "noopener,noreferrer");
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || "Gagal membuat link aktivasi Telegram.";
            dispatch(showAlert({ type: "error", message: msg, description: msg }));
        } finally {
            setTgLoading(false);
        }
    };

    const handleTestTelegram = async () => {
        if (!authBaseUrl) return;
        setTgLoading(true);
        try {
            const res = await api.post(`${authBaseUrl}/api/telegram/test`);
            dispatch(showAlert({
                type: "success",
                message: "Tes Terkirim",
                description: res.data?.message || "Pesan tes berhasil dikirim ke Telegram Anda.",
            }));
        } catch (err: any) {
            const msg = err?.response?.data?.message || "Gagal mengirim pesan tes Telegram.";
            dispatch(showAlert({ type: "error", message: msg, description: msg }));
        } finally {
            setTgLoading(false);
        }
    };

    const handleDisconnectTelegram = async () => {
        if (!authBaseUrl) return;
        if (!window.confirm("Set ulang koneksi Telegram pada akun ini? Setelah diset ulang, Anda atau pengguna lain dapat menghubungkan akun Telegram baru.")) return;
        setTgLoading(true);
        try {
            const res = await api.post(`${authBaseUrl}/api/telegram/disconnect`);
            setTgConnected(false);
            setTgEnabled(false);
            setTgUsername(null);
            setTgDeepLink(null);
            setTgPolling(false);
            await dispatch(getUser());
            dispatch(showAlert({
                type: "success",
                message: "Koneksi Direset",
                description: res.data?.message || "Koneksi Telegram berhasil direset dan siap dihubungkan ulang.",
            }));
        } catch (err: any) {
            const msg = err?.response?.data?.message || "Gagal mereset koneksi Telegram.";
            dispatch(showAlert({ type: "error", message: msg, description: msg }));
        } finally {
            setTgLoading(false);
        }
    };

    useEffect(() => {
        if (oldPasswordRef.current) {
            oldPasswordRef.current.focus();
        }
    }, [isEditing]);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (formUpdatePasswordRef.current) {
            const formData = new FormData(formUpdatePasswordRef.current);

            formData.append('_method', 'PATCH');
            api.post(`${process.env.NEXT_PUBLIC_BACKEND_URL_AUTH}/api/update-password`, formData)
                .then(res => {
                    dispatch(showAlert({ type: "success", message: res.data.message, description: res.data.message }))
                    setIsEditing(false);
                })
                .catch(err => {
                    dispatch(showAlert({ type: "error", message: err?.response?.data?.message, description: err.response?.data?.message || "No Message from Backend" }));
                    console.log(err);

                });
        }
    }

    return (
        <div className="flex flex-col space-y-6">
            <form ref={formUpdatePasswordRef} onSubmit={handleSubmit} autoComplete="off">
                <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 p-6 sm:p-8 transition-colors">
                    <div className="flex items-center gap-4 pb-5 mb-6 border-b border-slate-200/80 dark:border-[#243245]">
                        <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-slate-100">Update Password</h2>

                        <div className="ml-auto">
                            {isEditing ?
                                <>
                                    <button className="btn btn-error mx-2"
                                        type="button"
                                        onClick={() => setIsEditing(false)}
                                    >
                                        <span className="material-symbols-outlined !text-[20px]">
                                            cancel
                                        </span>
                                    </button>
                                    <button className="btn btn-primary"
                                        type="submit"
                                    >
                                        <span className="material-symbols-outlined !text-[20px]">
                                            save
                                        </span>
                                    </button>
                                </>
                                :
                                <button
                                    className="btn btn-error tooltip tooltip-top"
                                    data-tip="Edit"
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                >
                                    <span className="material-symbols-outlined !text-[20px]">
                                        edit
                                    </span>
                                </button>
                            }
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        <div className="relative">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Password Lama</label>
                            <input placeholder="Password Lama" className="ar-input-text-green w-full pr-10"
                                type={showOldPassword ? "text" : "password"}
                                readOnly={!isEditing}
                                name="old_password"
                                required={isEditing}
                                ref={oldPasswordRef}
                            />
                            <button
                                tabIndex={-1}
                                type="button"
                                className="absolute right-3 top-9 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                onClick={() => setShowOldPassword(!showOldPassword)}
                            >
                                {
                                    showOldPassword ?
                                        <span className="material-symbols-outlined !text-[20px]">visibility_off</span>
                                        : <span className="material-symbols-outlined !text-[20px]">visibility</span>
                                }
                            </button>
                        </div>
                        <div className="relative">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Password Baru</label>
                            <input placeholder="Password Baru" className="ar-input-text-green w-full pr-10"
                                type={showNewPassword ? "text" : "password"}
                                readOnly={!isEditing}
                                name="new_password"
                                required={isEditing}
                            />
                            <button
                                tabIndex={-1}
                                type="button"
                                className="absolute right-3 top-9 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                onClick={() => setShowNewPassword(!showNewPassword)}
                            >
                                {
                                    showNewPassword ?
                                        <span className="material-symbols-outlined !text-[20px]">visibility_off</span>
                                        : <span className="material-symbols-outlined !text-[20px]">visibility</span>
                                }
                            </button>
                        </div>
                        <div className="relative">
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Konfirmasi Password Baru</label>
                            <input placeholder="Ketik ulang password baru" className="ar-input-text-green w-full pr-10"
                                type={showConfirmPassword ? "text" : "password"}
                                readOnly={!isEditing}
                                name="new_password_confirmation"
                                required={isEditing}
                            />
                            <button
                                tabIndex={-1}
                                type="button"
                                className="absolute right-3 top-9 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                                {
                                    showConfirmPassword ?
                                        <span className="material-symbols-outlined !text-[20px]">visibility_off</span>
                                        : <span className="material-symbols-outlined !text-[20px]">visibility</span>
                                }
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {/* NOTIFIKASI TELEGRAM SECTION */}
            <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 px-6 sm:px-8 py-6 transition-colors">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                            <Send className="h-5 w-5 text-[#0088cc] dark:text-sky-400" />
                            <h3 className="text-base font-bold text-gray-800 dark:text-slate-100">Notifikasi Telegram</h3>
                            {tgConnected ? (
                                <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                        tgEnabled
                                            ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-700 dark:text-emerald-300"
                                            : "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-700/60 text-amber-700 dark:text-amber-300"
                                    }`}
                                >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {tgEnabled ? "Aktif" : "Terhubung (Nonaktif)"}
                                </span>
                            ) : (
                                <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                                    Belum Terhubung
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                            {tgConnected
                                ? `Terhubung dengan akun Telegram${tgUsername ? ` @${tgUsername}` : ""}. Notifikasi modul akan dikirim langsung ke bot Telegram.`
                                : `Hubungkan akun Anda dengan bot Telegram${tgBotUsername ? ` (@${tgBotUsername})` : ""} untuk menerima notifikasi langsung di Telegram.`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {!tgConnected ? (
                            <button
                                type="button"
                                onClick={handleActivateTelegram}
                                disabled={tgLoading || !tgConfigured}
                                className="inline-flex items-center gap-2 rounded-xl bg-[#0088cc] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0077b5] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                <Send className="h-4 w-4" />
                                {tgLoading ? "Menyiapkan..." : "Aktifkan Notifikasi Telegram"}
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={handleTestTelegram}
                                    disabled={tgLoading || !tgEnabled}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 dark:border-sky-700/70 bg-sky-50 dark:bg-sky-950/50 px-3.5 py-2 text-xs font-semibold text-sky-800 dark:text-sky-300 transition hover:bg-sky-100 dark:hover:bg-sky-900/60 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    Tes Notif
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDisconnectTelegram}
                                    disabled={tgLoading}
                                    title="Set ulang koneksi Telegram agar bisa dihubungkan ulang dengan akun lain"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 transition hover:bg-rose-100 dark:hover:bg-rose-900/60 disabled:opacity-50 cursor-pointer"
                                >
                                    <Unlink className="h-3.5 w-3.5" />
                                    Set Ulang
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {!tgConfigured && (
                    <p className="mt-3 rounded-lg border border-amber-200 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                        Bot Telegram belum dikonfigurasi pada server (<code>TELEGRAM_BOT_TOKEN</code> belum diisi di <code>.env</code> Auth-BPOM).
                    </p>
                )}

                {!tgConnected && tgDeepLink && (
                    <div className="mt-4 rounded-xl border border-sky-200 dark:border-sky-700/70 bg-sky-50/70 dark:bg-sky-950/40 p-4 text-xs text-sky-900 dark:text-sky-200">
                        <p className="font-semibold">Menunggu konfirmasi dari Telegram...</p>
                        <p className="mt-1 text-sky-800 dark:text-sky-300">
                            1. Buka bot Telegram melalui tombol di bawah lalu tekan <strong>Start</strong>.<br />
                            2. Status di halaman ini akan otomatis berubah menjadi terhubung setelah Anda menekan Start.
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <a
                                href={tgDeepLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0088cc] px-3 py-1.5 font-semibold text-white hover:bg-[#0077b5]"
                            >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Buka Bot Telegram
                            </a>
                            <button
                                type="button"
                                onClick={() => checkTelegramConnection(false)}
                                disabled={tgLoading}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-[#16202e] px-3 py-1.5 font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 ${tgPolling || tgLoading ? "animate-spin" : ""}`} />
                                Cek Status Koneksi
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setTgDeepLink(null);
                                    setTgPolling(false);
                                }}
                                className="inline-flex items-center rounded-lg px-2.5 py-1.5 font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                                Batal
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

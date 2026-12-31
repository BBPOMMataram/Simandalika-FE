"use client";

import { showAlert } from "@/features/alertSlice";
import { getUser } from "@/features/authSlice";
import { AppDispatch } from "@/redux/store";
import { User } from "@/types/auth";
import api from "@/utils/api";
import dayjs from "@/utils/dayjs";
import { getAuthStorageUrl, getUserPhotoUrl } from "@/utils/userPhoto";
import { CheckCircle2, PenTool, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import SignatureCanvas from "react-signature-canvas";

export default function Profile({ user, updateCallName, callName }: { user: User | null, updateCallName: (name: string) => void, callName: string }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [gelarDepan, setGelarDepan] = useState("");
    const [gelarBelakang, setGelarBelakang] = useState("");
    const [savingProfile, setSavingProfile] = useState(false);
    const [isEditingTtd, setIsEditingTtd] = useState(false);
    const [savingTtd, setSavingTtd] = useState(false);
    const [confirmDeleteTtd, setConfirmDeleteTtd] = useState(false);
    const [listFungsi, setListFungsi] = useState([]);
    const [fungsiId, setFungsiId] = useState(user?.employee?.fungsi_id ?? "");
    const [groupJabatan, setGroupJabatan] = useState("");

    const fullNameRef = useRef<HTMLInputElement>(null);
    const formProfileRef = useRef<HTMLFormElement>(null);
    const signatureSelectRef = useRef<any>(null)

    const dispatch = useDispatch<AppDispatch>()

    const getFungsi = () => {
        api.get(`${process.env.NEXT_PUBLIC_BACKEND_URL_AUTH}/api/fungsis`)
            .then(res => {
                setListFungsi(res.data);
            })
            .catch(err => {
                console.log(err);
            });
    }

    useEffect(() => {
        getFungsi();
    }, [])

    useEffect(() => {
        if (user) {
            setName(user.name);
            setEmail(user.email);
            setGelarDepan(user.employee?.gelar_depan ?? "");
            setGelarBelakang(user.employee?.gelar_belakang ?? "");
            setFungsiId(user.employee?.fungsi_id ?? "");

            if (user.employee?.group_jabatan?.id === 1) {
                setGroupJabatan("Kepala Balai")
            } else if (user.employee?.group_jabatan?.id === 2) {
                setGroupJabatan("Kepala Tata Usaha")
            }
            else if (user.employee?.group_jabatan?.id === 3) {
                setGroupJabatan("Ketua Tim")
                if (user.employee?.is_ppk) {
                    setGroupJabatan("Ketua Tim - PPK")
                }

                if (user.employee?.is_katim_pengujian) {
                    setGroupJabatan("Ketua Tim Pengujian")
                    if (user.employee?.is_ppk) {
                        setGroupJabatan("Ketua Tim Pengujian - PPK")
                    }
                }
            } else if (user.employee?.group_jabatan?.id === 4) {
                setGroupJabatan("Staf")
                if (user.employee?.is_ppk) {
                    setGroupJabatan("PPK")
                }
            } else if (user.employee?.group_jabatan?.id === 5) {
                setGroupJabatan("Staf OS")
            }
        }
    }, [user]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const isFungsiEmpty =
            !fungsiId ||
            String(fungsiId).trim() === "" ||
            Number(fungsiId) <= 0;
        if (user?.employee && isFungsiEmpty) {
            dispatch(showAlert({
                type: "error",
                message: "Fungsi Wajib Dipilih",
                description: "Silakan pilih Fungsi terlebih dahulu (tidak boleh dibiarkan pada 'Pilih Fungsi').",
            }));
            return;
        }

        if (formProfileRef.current) {
            const formData = new FormData(formProfileRef.current);
            formData.append('_method', 'PATCH');

            setSavingProfile(true);
            try {
                const res = await api.post(`${process.env.NEXT_PUBLIC_BACKEND_URL_AUTH}/api/update-profile`, formData);
                dispatch(showAlert({ type: "success", message: res.data.message || "Profil berhasil diperbarui", description: res.data.message || "Data profil Anda telah disimpan." }));
                await dispatch(getUser());
            } catch (err: any) {
                const message = err?.response?.data?.message || "Gagal menyimpan profil.";
                dispatch(showAlert({ type: "error", message, description: message }));
            } finally {
                setSavingProfile(false);
            }
        }
    };

    const handleSaveTtd = async () => {
        if (!user) return;
        if (!signatureSelectRef.current || signatureSelectRef.current.isEmpty()) {
            dispatch(showAlert({
                type: "error",
                message: "Tanda Tangan Kosong",
                description: "Silakan buat tanda tangan pada kotak terlebih dahulu sebelum menyimpan.",
            }));
            return;
        }

        const formData = new FormData();
        formData.append('_method', 'PATCH');
        formData.append('name', user.name || name);
        formData.append('email', user.email || email);
        formData.append('signature_path', signatureSelectRef.current.toDataURL());

        setSavingTtd(true);
        try {
            const res = await api.post(`${process.env.NEXT_PUBLIC_BACKEND_URL_AUTH}/api/update-profile`, formData);
            dispatch(showAlert({
                type: "success",
                message: "Tanda Tangan Tersimpan",
                description: res.data.message || "Tanda tangan digital berhasil diperbarui.",
            }));
            await dispatch(getUser());
            setIsEditingTtd(false);
        } catch (err: any) {
            const message = err?.response?.data?.message || "Gagal menyimpan tanda tangan.";
            dispatch(showAlert({ type: "error", message, description: message }));
        } finally {
            setSavingTtd(false);
        }
    };

    const handleDeleteTtd = async () => {
        if (!user) return;
        const formData = new FormData();
        formData.append('_method', 'PATCH');
        formData.append('name', user.name || name);
        formData.append('email', user.email || email);
        formData.append('delete_signature', '1');

        setSavingTtd(true);
        try {
            await api.post(`${process.env.NEXT_PUBLIC_BACKEND_URL_AUTH}/api/update-profile`, formData);
            dispatch(showAlert({
                type: "success",
                message: "Tanda Tangan Dihapus",
                description: "Tanda tangan digital berhasil dihapus dari profil Anda.",
            }));
            await dispatch(getUser());
            setConfirmDeleteTtd(false);
            setIsEditingTtd(false);
        } catch (err: any) {
            const message = err?.response?.data?.message || "Gagal menghapus tanda tangan.";
            dispatch(showAlert({ type: "error", message, description: message }));
        } finally {
            setSavingTtd(false);
        }
    };

    return (
        <div className="flex flex-col space-y-6">
            <form ref={formProfileRef} onSubmit={handleSubmit} className="space-y-6">
                {/* CARD IDENTITAS & DATA AKUN */}
                <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 overflow-hidden transition-colors">
                    <div className="h-1.5 w-full bpom-gradient-flow" />
                    <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200/80 dark:border-[#243245]">
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center gap-4">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={getUserPhotoUrl(user?.photo_path)}
                                    alt="Profile photo"
                                    width={64}
                                    height={64}
                                    className="w-16 h-16 rounded-full object-cover ring-2 ring-slate-200 dark:ring-slate-600 hover:ring-emerald-400/80 transition-all duration-300"
                                    onError={(event) => {
                                        event.currentTarget.src = "/assets/images/noimage.webp";
                                    }}
                                />
                                <div>
                                    <h3 className="md:text-lg font-semibold text-gray-800 dark:text-slate-100">{`${gelarDepan ? gelarDepan + ". " : ""}${name}${gelarBelakang ? ", " + gelarBelakang : ""}`}</h3>
                                    <p className="text-xs md:text-sm text-gray-500 dark:text-slate-400">{groupJabatan}</p>
                                </div>
                            </div>
                            <div className="text-xs flex flex-col">
                                <label htmlFor="photo_path" className="text-slate-600 dark:text-slate-300 font-medium mb-1">Ubah Foto Profil</label>
                                <input
                                    id="photo_path"
                                    type="file"
                                    accept="image/*"
                                    name="photo_path"
                                    className="ar-input-text-green text-xs w-full sm:w-64 file:mr-3 file:rounded-md file:border file:border-slate-300 dark:file:border-slate-600 file:bg-slate-100 dark:file:bg-slate-800 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-slate-700 dark:file:text-slate-200 hover:file:bg-slate-200 dark:hover:file:bg-slate-700 file:cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                        <div>
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Nama lengkap</label>
                            <input type="text" placeholder="Nama lengkap" className="ar-input-text-green w-full"
                                ref={fullNameRef}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                name="name"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Email</label>
                            <input type="text" placeholder="Email" className="ar-input-text-green w-full"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                name="email"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Nama panggilan</label>
                            <input type="text" placeholder="Nama panggilan" className="ar-input-text-green w-full"
                                value={callName}
                                onChange={(e) => updateCallName(e.target.value)}
                                name="call_name"
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium text-slate-600 dark:text-slate-300">NIK</label>
                            <input type="text" placeholder="NIK" className="ar-input-text-green w-full"
                                defaultValue={user?.nik || ""}
                                name="nik"
                            />
                        </div>
                    </div>
                    </div>
                </div>

                {/* EMPLOYEE SECTION */}
                {
                    user?.employee &&
                    <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 px-6 sm:px-8 py-6 transition-colors">
                        <div className="pb-3.5 mb-5 border-b border-slate-200/80 dark:border-[#243245]">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                Data Kepegawaian
                            </h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">NIP</label>
                                <input type="text" placeholder="NIP" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.nip || ""}
                                    name="employee[nip]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Gelar Depan</label>
                                <input type="text" placeholder="Gelar Depan" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.gelar_depan || ""}
                                    onChange={(e) => setGelarDepan(e.target.value)}
                                    name="employee[gelar_depan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Gelar Belakang</label>
                                <input type="text" placeholder="Gelar Belakang" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.gelar_belakang || ""}
                                    onChange={(e) => setGelarBelakang(e.target.value)}
                                    name="employee[gelar_belakang]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Jabatan</label>
                                <input type="text" placeholder="Jabatan" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.jabatan || ""}
                                    name="employee[jabatan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Golongan</label>
                                <input type="text" placeholder="Golongan" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.golongan || ""}
                                    name="employee[golongan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Pangkat</label>
                                <input type="text" placeholder="Pangkat" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.pangkat || ""}
                                    name="employee[pangkat]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                                    <span>Fungsi <span className="text-rose-600 dark:text-rose-400">*</span></span>
                                    {(!fungsiId || String(fungsiId).trim() === "" || Number(fungsiId) <= 0) && (
                                        <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-600/50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                            Belum dipilih
                                        </span>
                                    )}
                                </label>
                                <select
                                    className={`ar-input-text-green w-full ${
                                        !fungsiId || String(fungsiId).trim() === "" || Number(fungsiId) <= 0
                                            ? "!border-amber-400 dark:!border-amber-500/80 bg-amber-50/40 dark:bg-amber-950/30"
                                            : ""
                                    }`}
                                    name="employee[fungsi_id]"
                                    value={fungsiId}
                                    onChange={(e) => setFungsiId(e.target.value)}
                                >
                                    <option value="">Pilih Fungsi</option>

                                    {listFungsi?.map((fungsi: any) => (
                                        <option key={fungsi.id} value={String(fungsi.id)}>
                                            {fungsi.name}
                                        </option>
                                    ))}
                                </select>
                                {(!fungsiId || String(fungsiId).trim() === "" || Number(fungsiId) <= 0) && (
                                    <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                                        Harap pilih Fungsi Anda (tidak boleh dibiarkan pada &ldquo;Pilih Fungsi&rdquo;).
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                }

                {/* STUDENT SECTION */}
                {
                    user?.student &&
                    <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 px-6 sm:px-8 py-6 transition-colors">
                        <div className="pb-3.5 mb-5 border-b border-slate-200/80 dark:border-[#243245]">
                            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                Data Mahasiswa
                            </h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Universitas</label>
                                <input type="text" placeholder="Universitas" className="ar-input-text-green w-full"
                                    defaultValue={user.student.university || ""}
                                    name="student[university]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Jurusan</label>
                                <input type="text" placeholder="Jurusan" className="ar-input-text-green w-full"
                                    defaultValue={user.student.jurusan || ""}
                                    name="student[jurusan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">NIM</label>
                                <input type="text" placeholder="NIM" className="ar-input-text-green w-full"
                                    defaultValue={user.student.nim || ""}
                                    name="student[nim]"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Angkatan</label>
                                <input type="text" placeholder="Angkatan" className="ar-input-text-green w-full"
                                    defaultValue={user.student.angkatan || ""}
                                    name="student[angkatan]"
                                />
                            </div>
                        </div>
                    </div>
                }

                {/* TOMBOL SIMPAN PROFIL (DI BAWAH DATA PROFIL, ATAS CARD TTD) */}
                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#005baa] dark:bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004b8d] dark:hover:bg-sky-500 disabled:opacity-60 cursor-pointer"
                    >
                        <Save className="h-4 w-4" />
                        {savingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
                    </button>
                </div>
            </form>

            {/* CARD TANDA TANGAN (EDIT & SIMPAN TERPISAH) */}
            <div id="ttd" className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 px-6 sm:px-8 py-6 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200/80 dark:border-[#243245]">
                    <div className="flex items-center gap-2.5">
                        <PenTool className="h-5 w-5 text-[#005baa] dark:text-sky-400" />
                        <h3 className="text-base font-bold text-gray-800 dark:text-slate-100">Tanda Tangan Digital</h3>
                        {user?.signature_path ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Sudah Terisi
                            </span>
                        ) : (
                            <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-700/60 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                                Belum Diisi
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        {isEditingTtd ? (
                            <>
                                <button
                                    type="button"
                                    disabled={savingTtd}
                                    onClick={() => setIsEditingTtd(false)}
                                    className="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    disabled={savingTtd}
                                    onClick={handleSaveTtd}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition disabled:opacity-60 cursor-pointer"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    {savingTtd ? "Menyimpan TTD..." : "Simpan TTD"}
                                </button>
                            </>
                        ) : (
                            <>
                                {user?.signature_path && (
                                    confirmDeleteTtd ? (
                                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1">
                                            <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">Hapus TTD?</span>
                                            <button
                                                type="button"
                                                disabled={savingTtd}
                                                onClick={() => setConfirmDeleteTtd(false)}
                                                className="rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                                            >
                                                Batal
                                            </button>
                                            <button
                                                type="button"
                                                disabled={savingTtd}
                                                onClick={handleDeleteTtd}
                                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 transition disabled:opacity-60 cursor-pointer"
                                            >
                                                {savingTtd ? "Menghapus..." : "Ya, Hapus"}
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={savingTtd}
                                            onClick={() => setConfirmDeleteTtd(true)}
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition disabled:opacity-50 cursor-pointer"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Hapus TTD
                                        </button>
                                    )
                                )}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setConfirmDeleteTtd(false);
                                        setIsEditingTtd(true);
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                                >
                                    <PenTool className="h-3.5 w-3.5" />
                                    {user?.signature_path ? "Edit TTD" : "Buat TTD"}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {isEditingTtd ? (
                    <div className="space-y-2.5">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Gambarkan tanda tangan Anda pada kotak kertas putih di bawah lalu klik <strong className="text-slate-700 dark:text-slate-200">Simpan TTD</strong>.
                        </p>
                        <div className="signature-paper w-fit rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-500 bg-white p-2 shadow-inner">
                            <SignatureCanvas
                                canvasProps={{
                                    className: "bg-white rounded-lg",
                                    width: 280,
                                    height: 160,
                                }}
                                ref={signatureSelectRef}
                            />
                        </div>
                        <button
                            className="w-fit text-rose-600 dark:text-rose-400 flex items-center justify-start gap-1 text-xs font-semibold hover:underline cursor-pointer"
                            type="button"
                            onClick={() => signatureSelectRef.current?.clear()}
                        >
                            <span className="material-symbols-outlined !text-[18px]">change_circle</span>
                            <span>Bersihkan Kanvas</span>
                        </button>
                    </div>
                ) : (
                    <div>
                        {user?.signature_path ? (
                            <div className="signature-paper w-fit rounded-xl border border-slate-200 dark:border-slate-500 bg-white p-3 shadow-xs">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={getAuthStorageUrl(user.signature_path)}
                                    alt="Signature Image"
                                    width={160}
                                    height={90}
                                    className="h-24 w-auto object-contain"
                                    onError={(event) => {
                                        event.currentTarget.src = "/assets/images/noimage.svg";
                                    }}
                                />
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Belum ada tanda tangan digital yang tersimpan. Klik tombol <strong className="text-slate-700 dark:text-slate-200">Buat TTD</strong> di atas untuk menambahkan.
                            </p>
                        )}
                    </div>
                )}
            </div>

            <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/90 dark:border-[#29384d] shadow-sm dark:shadow-lg dark:shadow-black/25 px-6 sm:px-8 py-4 text-xs transition-colors">
                <div>
                    <p className="text-slate-500 dark:text-slate-400">Join since {user?.created_at ? dayjs(user.created_at).format("DD MMMM YYYY") : "-"}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        <span className="capitalize">{user?.employee && `${user?.employee.group_jabatan?.name} ${user?.employee.fungsi?.name} ${user?.employee.unit_kerja}`}</span>
                        <span>{user?.student && `Mahasiswa PKL ${user?.student.university}`}</span>
                    </p>
                </div>
            </div>
        </div>
    );
}

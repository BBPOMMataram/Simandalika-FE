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
        <div className="flex flex-col">
            <form ref={formProfileRef} onSubmit={handleSubmit}>
                <div className="bg-white rounded-2xl shadow p-8">
                    <div className="flex flex-wrap gap-4 mb-8">
                        <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center gap-4">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={getUserPhotoUrl(user?.photo_path)}
                                    alt="Profile photo"
                                    width={64}
                                    height={64}
                                    className="w-16 h-16 rounded-full object-cover"
                                    onError={(event) => {
                                        event.currentTarget.src = "/assets/images/noimage.webp";
                                    }}
                                />
                                <div>
                                    <h3 className=" md:text-lg font-semibold text-gray-800">{`${gelarDepan ? gelarDepan + ". " : ""}${name}${gelarBelakang ? ", " + gelarBelakang : ""}`}</h3>
                                    <p className="text-xs md:text-sm text-gray-500">{groupJabatan}</p>
                                </div>
                            </div>
                            <div className="text-xs flex flex-col">
                                <label htmlFor="photo_path" className="text-gray-500 mb-1">Ubah Foto Profil</label>
                                <input id="photo_path" type="file" accept="image/*" name="photo_path" className="ar-input-text-green text-xs w-56" />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="text-sm text-gray-500">Nama lengkap</label>
                            <input type="text" placeholder="Nama lengkap" className="ar-input-text-green w-full"
                                ref={fullNameRef}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                name="name"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Email</label>
                            <input type="text" placeholder="Email" className="ar-input-text-green w-full"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                name="email"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">Nama panggilan</label>
                            <input type="text" placeholder="Nama panggilan" className="ar-input-text-green w-full"
                                value={callName}
                                onChange={(e) => updateCallName(e.target.value)}
                                name="call_name"
                            />
                        </div>
                        <div>
                            <label className="text-sm text-gray-500">NIK</label>
                            <input type="text" placeholder="NIK" className="ar-input-text-green w-full"
                                defaultValue={user?.nik || ""}
                                name="nik"
                            />
                        </div>
                    </div>
                </div>

                {/* EMPLOYEE SECTION */}
                {
                    user?.employee &&
                    <div className="bg-white rounded-2xl shadow px-8 py-6 mt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="text-sm text-gray-500">NIP</label>
                                <input type="text" placeholder="NIP" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.nip || ""}
                                    name="employee[nip]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Gelar Depan</label>
                                <input type="text" placeholder="Gelar Depan" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.gelar_depan || ""}
                                    onChange={(e) => setGelarDepan(e.target.value)}
                                    name="employee[gelar_depan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Gelar Belakang</label>
                                <input type="text" placeholder="Gelar Belakang" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.gelar_belakang || ""}
                                    onChange={(e) => setGelarBelakang(e.target.value)}
                                    name="employee[gelar_belakang]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Jabatan</label>
                                <input type="text" placeholder="Jabatan" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.jabatan || ""}
                                    name="employee[jabatan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Golongan</label>
                                <input type="text" placeholder="Golongan" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.golongan || ""}
                                    name="employee[golongan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Pangkat</label>
                                <input type="text" placeholder="Pangkat" className="ar-input-text-green w-full"
                                    defaultValue={user.employee.pangkat || ""}
                                    name="employee[pangkat]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500 flex items-center gap-2">
                                    <span>Fungsi <span className="text-rose-600">*</span></span>
                                    {(!fungsiId || String(fungsiId).trim() === "" || Number(fungsiId) <= 0) && (
                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                            Belum dipilih
                                        </span>
                                    )}
                                </label>
                                <select
                                    className={`ar-input-text-green w-full ${
                                        !fungsiId || String(fungsiId).trim() === "" || Number(fungsiId) <= 0
                                            ? "!border-amber-400 bg-amber-50/40"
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
                                    <p className="mt-1 text-xs font-medium text-amber-700">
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
                    <div className="bg-white rounded-2xl shadow px-8 py-6 mt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="text-sm text-gray-500">Universitas</label>
                                <input type="text" placeholder="Universitas" className="ar-input-text-green w-full"
                                    defaultValue={user.student.university || ""}
                                    name="student[university]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Jurusan</label>
                                <input type="text" placeholder="Jurusan" className="ar-input-text-green w-full"
                                    defaultValue={user.student.jurusan || ""}
                                    name="student[jurusan]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">NIM</label>
                                <input type="text" placeholder="NIM" className="ar-input-text-green w-full"
                                    defaultValue={user.student.nim || ""}
                                    name="student[nim]"
                                />
                            </div>
                            <div>
                                <label className="text-sm text-gray-500">Angkatan</label>
                                <input type="text" placeholder="Angkatan" className="ar-input-text-green w-full"
                                    defaultValue={user.student.angkatan || ""}
                                    name="student[angkatan]"
                                />
                            </div>
                        </div>
                    </div>
                }

                {/* TOMBOL SIMPAN PROFIL (DI BAWAH DATA PROFIL, ATAS CARD TTD) */}
                <div className="mt-5 flex justify-end">
                    <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#005baa] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004b8d] disabled:opacity-60 cursor-pointer"
                    >
                        <Save className="h-4 w-4" />
                        {savingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
                    </button>
                </div>
            </form>

            {/* CARD TANDA TANGAN (EDIT & SIMPAN TERPISAH) */}
            <div id="ttd" className="bg-white rounded-2xl shadow px-8 py-6 mt-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2.5">
                        <PenTool className="h-5 w-5 text-[#005baa]" />
                        <h3 className="text-base font-bold text-gray-800">Tanda Tangan Digital</h3>
                        {user?.signature_path ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Sudah Terisi
                            </span>
                        ) : (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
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
                                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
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
                                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1">
                                            <span className="text-[11px] font-semibold text-rose-700">Hapus TTD?</span>
                                            <button
                                                type="button"
                                                disabled={savingTtd}
                                                onClick={() => setConfirmDeleteTtd(false)}
                                                className="rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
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
                                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition disabled:opacity-50 cursor-pointer"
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
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                >
                                    <PenTool className="h-3.5 w-3.5" />
                                    {user?.signature_path ? "Edit TTD" : "Buat TTD"}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {isEditingTtd ? (
                    <div className="space-y-2">
                        <p className="text-xs text-gray-500">
                            Gambarkan tanda tangan Anda pada kotak di bawah lalu klik <strong>Simpan TTD</strong>.
                        </p>
                        <div className="w-fit rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 p-2">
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
                            className="w-fit text-rose-600 flex items-center justify-start gap-1 text-xs font-semibold hover:underline cursor-pointer"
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
                            <div className="w-fit rounded-xl border border-slate-200 bg-slate-50/60 p-3">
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
                            <p className="text-xs text-slate-500">
                                Belum ada tanda tangan digital yang tersimpan. Klik tombol <strong>Buat TTD</strong> di atas untuk menambahkan.
                            </p>
                        )}
                    </div>
                )}
            </div>

            <div className="bg-white rounded-2xl shadow px-8 py-4 mt-6 text-xs">
                <div>
                    <p className="text-gray-400">Join since {user?.created_at ? dayjs(user.created_at).format("DD MMMM YYYY") : "-"}</p>
                    <p className="text-gray-400 mt-1">
                        <span className="capitalize">{user?.employee && `${user?.employee.group_jabatan?.name} ${user?.employee.fungsi?.name} ${user?.employee.unit_kerja}`}</span>
                        <span>{user?.student && `Mahasiswa PKL ${user?.student.university}`}</span>
                    </p>
                </div>
            </div>
        </div>
    );
}

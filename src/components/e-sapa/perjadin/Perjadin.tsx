"use client";

import api from "@/utils/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import 'dayjs/locale/id';
import SearchableSelect from "@/components/e-sapa/common/SearchableSelect";

dayjs.locale('id');

export default function PerjadinComponent({ formOnly = false }: { formOnly?: boolean }) {
    const router = useRouter();
    const [perjadinData, setPerjadinData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState("10");
    const [searchInput, setSearchInput] = useState("");
    const [activeSearch, setActiveSearch] = useState("");
    const [paginationData, setPaginationData] = useState<any>(null);

    const [isFormOpen, setIsFormOpen] = useState(formOnly);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    // State for delete confirmation modal
    const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
    
    // State Form
    const [optSuratTugas, setOptSuratTugas] = useState<any[]>([]);
    const [selectedStId, setSelectedStId] = useState("");
    const [isLuarDaerah, setIsLuarDaerah] = useState(false);
    
    // Array dinamis untuk list petugas dari ST yang dipilih
    const [petugasList, setPetugasList] = useState<any[]>([]);
    const [editId, setEditId] = useState<number | null>(null);

    const fetchData = useCallback(async (url?: string) => {
        setLoading(true);
        const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
        let endpoint = url || `${baseURL}/api/perjadin?page=${currentPage}&value_per_page=${perPage}&name=${activeSearch}`;

        try {
            const res = await api.get(endpoint);
            const responseData = res.data;
            if (Array.isArray(responseData)) {
                setPerjadinData(responseData);
            } else if (Array.isArray(responseData?.data)) {
                setPerjadinData(responseData.data);
                setPaginationData(responseData);
            }
        } catch (err) {
            console.error("Gagal mengambil data:", err);
            setPerjadinData([]);
        } finally {
            setLoading(false);
        }
    }, [currentPage, perPage, activeSearch]);

    useEffect(() => {
        if (!formOnly) {
            fetchData();
        }
    }, [fetchData, formOnly]);

    useEffect(() => {
        const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
        const fetchOptSuratTugas = async () => {
            try {
                const res = await api.get(`${baseURL}/api/st?limit=1000`);
                setOptSuratTugas(res.data?.data || res.data);
            } catch (err) {
                console.error("Gagal mengambil data ST opsi:", err);
            }
        };
        fetchOptSuratTugas();
    }, []);

    const handleCloseForm = () => {
        if (formOnly) {
            router.push("/e-sapa/perjadin");
        } else {
            setIsFormOpen(false);
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setCurrentPage(1);
        setActiveSearch(searchInput);
    };

    const handleResetSearch = () => {
        setSearchInput("");
        setActiveSearch("");
        setCurrentPage(1);
    };

    const handleOpenAdd = () => {
        setEditId(null);
        setSelectedStId("");
        setPetugasList([]);
        setIsLuarDaerah(false);
        setIsFormOpen(true);
    };

    const handleStChange = async (val: string | React.ChangeEvent<HTMLSelectElement>) => {
        const id = typeof val === "string" ? val : val.target.value;
        setSelectedStId(id);
        
        if (!id) {
            setPetugasList([]);
            return;
        }

        try {
            const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
            const res = await api.get(`${baseURL}/api/data-petugas/${id}`);
            const dataPetugas = res.data;
            
            const formatted = dataPetugas.map((lp: any) => ({
                id_list_petugas: lp.id,
                nm_petugas: lp.petugas?.nm_petugas,
                uh: "",
                uh_ket: "",
                penginapan: "",
                penginapan_ket: "",
                transport: "",
                transport_ket: "",
                transports_luar: [{ transport_name: "", transport_nilai: "", lokasi_awal: "", lokasi_tujuan: "", transport_ket_luar: "" }]
            }));
            setPetugasList(formatted);
        } catch (error) {
            console.error(error);
            toast.error("Gagal mengambil data petugas ST");
        }
    };

    const handleOpenEdit = (item: any) => {
        setEditId(item.id);
        const hasLuar = item.transport_luar && item.transport_luar.length > 0;
        setIsLuarDaerah(hasLuar);

        const lp = item.list_petugas;
        setPetugasList([{
            id_list_petugas: lp?.id,
            nm_petugas: lp?.petugas?.nm_petugas,
            uh: item.uh || "",
            uh_ket: item.uh_ket || "",
            penginapan: item.penginapan || "",
            penginapan_ket: item.penginapan_ket || "",
            transport: item.transport || "",
            transport_ket: item.transport_ket || "",
            transports_luar: hasLuar ? item.transport_luar : [{ transport_name: "", transport_nilai: "", lokasi_awal: "", lokasi_tujuan: "", transport_ket_luar: "" }]
        }]);

        setIsFormOpen(true);
    };

    const handleDelete = (id: number) => {
        setDeleteConfirmId(id);
    };

    const executeDelete = async () => {
        if (!deleteConfirmId) return;

        const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
        try {
            const res = await api.delete(`${baseURL}/api/perjadin/${deleteConfirmId}`);
            toast.success(res.data?.msg || "Data berhasil dihapus");
            fetchData();
        } catch (err) {
            toast.error("Gagal menghapus data");
        } finally {
            setDeleteConfirmId(null);
        }
    };

    const handleDownloadKwitansi = (id: number) => {
        const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
        window.open(`${baseURL}/api/download-kwitansi/${id}`, "_blank");
    };

    const handleDownloadNominatif = (id: number) => {
        const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
        window.open(`${baseURL}/api/download-nominatif/${id}`, "_blank");
    };

    const updateField = (idx: number, field: string, value: any) => {
        const arr = [...petugasList];
        arr[idx][field] = value;
        setPetugasList(arr);
    };

    const updateTransportLuar = (petugasIdx: number, transIdx: number, field: string, value: any) => {
        const arr = [...petugasList];
        arr[petugasIdx].transports_luar[transIdx][field] = value;
        setPetugasList(arr);
    };

    const addTransportLuarRow = (petugasIdx: number) => {
        const arr = [...petugasList];
        arr[petugasIdx].transports_luar.push({ transport_name: "", transport_nilai: "", lokasi_awal: "", lokasi_tujuan: "", transport_ket_luar: "" });
        setPetugasList(arr);
    };

    const removeTransportLuarRow = (petugasIdx: number, transIdx: number) => {
        const arr = [...petugasList];
        arr[petugasIdx].transports_luar.splice(transIdx, 1);
        setPetugasList(arr);
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (petugasList.length === 0) {
            toast.error("Tidak ada petugas yang dipilih!");
            return;
        }

        setIsSubmitting(true);

        const payload: any = {
            id_list_petugas: petugasList.map(p => p.id_list_petugas),
            uh: petugasList.map(p => p.uh),
            uh_ket: petugasList.map(p => p.uh_ket),
            penginapan: petugasList.map(p => p.penginapan),
            penginapan_ket: petugasList.map(p => p.penginapan_ket),
            transport: petugasList.map(p => p.transport),
            transport_ket: petugasList.map(p => p.transport_ket),
        };

        if (isLuarDaerah) {
            const names: string[] = [];
            const nilais: string[] = [];
            const awals: string[] = [];
            const tujuans: string[] = [];
            const kets: string[] = [];

            petugasList.forEach((p) => {
                p.transports_luar.forEach((tl: any) => {
                    if (tl.transport_name) {
                        names.push(tl.transport_name);
                        nilais.push(tl.transport_nilai);
                        awals.push(tl.lokasi_awal);
                        tujuans.push(tl.lokasi_tujuan);
                        kets.push(tl.transport_ket_luar);
                    }
                });
            });

            payload.transport_name = names;
            payload.transport_nilai = nilais;
            payload.lokasi_awal = awals;
            payload.lokasi_tujuan = tujuans;
            payload.transport_ket_luar = kets;
        }

        const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL_ESAPA ;
        
        try {
            const request = editId 
                ? api.put(`${baseURL}/api/perjadin/${editId}`, payload)
                : api.post(`${baseURL}/api/perjadin`, payload);

            const res = await request;
            toast.success(res.data?.msg || "Data berhasil disimpan");
            if (formOnly) {
                router.push("/e-sapa/perjadin");
            } else {
                setIsFormOpen(false);
                fetchData();
            }
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Gagal menyimpan data");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStartingNumber = () => {
        if (!paginationData?.meta?.current_page && !paginationData?.current_page) return 1;
        const page = paginationData?.meta?.current_page || paginationData?.current_page;
        return (page - 1) * parseInt(perPage) + 1;
    };

    const formatRp = (value: number | string | null | undefined) => {
        if (!value) return "-";
        return "Rp. " + Number(value).toLocaleString("id-ID");
    };

    const totalData = paginationData?.meta?.total || paginationData?.total || perjadinData.length;
    const currentTampilDari = getStartingNumber();
    const currentTampilSampai = currentTampilDari + perjadinData.length - 1;
    const isPaginationValid = (paginationData?.meta?.links || paginationData?.links) && (paginationData?.meta?.last_page > 1 || paginationData?.last_page > 1);

    if (isFormOpen) {
        return (
            <div className="p-4 sm:p-5 w-full max-w-full overflow-hidden">
                <div className="max-w-[1400px] mx-auto">
                    <div className="mb-3">
                        <div className="text-[11px] text-slate-500">
                            Perjalanan Dinas <span className="mx-1">&gt;</span> <span className="text-teal-700 font-medium">Form</span>
                        </div>
                        <h1 className="text-lg sm:text-xl font-bold text-slate-800">
                            {editId ? 'Ubah' : 'Tambah'} Rincian Perjalanan Dinas
                        </h1>
                    </div>

                    <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
                        <div className="p-4 sm:p-5">
                            <form onSubmit={handleFormSubmit} id="main" className="text-xs">
                                {!editId && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 pb-4 border-b border-slate-100">
                                        <div className="flex flex-col">
                                            <label className="mb-1 text-xs font-semibold text-slate-700">Pilih Surat Tugas</label>
                                            <SearchableSelect
                                                compact
                                                options={optSuratTugas.map((st: any) => ({
                                                    value: String(st.id),
                                                    label: `${st.nomor_surat}`,
                                                    sublabel: [
                                                        st.nama_kegiatan ? `Kegiatan: ${st.nama_kegiatan}` : "",
                                                        st.mak_kegiatan ? `MAK: ${st.mak_kegiatan}` : "",
                                                        st.wilayah_tugas ? `Wilayah: ${st.wilayah_tugas}` : ""
                                                    ].filter(Boolean).join(" | ") || undefined
                                                }))}
                                                value={selectedStId || ""}
                                                onChange={handleStChange}
                                                placeholder="-- Cari Surat Tugas --"
                                                searchPlaceholder="Ketik nomor surat, kegiatan, atau wilayah..."
                                                required={!editId}
                                            />
                                        </div>
                                        <div className="flex items-center justify-between bg-teal-50 border border-teal-100 px-3.5 py-2.5 rounded-lg">
                                            <div>
                                                <h3 className="font-bold text-teal-800 text-xs">Mode Penugasan Luar Daerah</h3>
                                                <p className="text-[10px] text-teal-600">Aktifkan jika menggunakan &gt; 1 moda transportasi.</p>
                                            </div>
                                            <label className="cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    className="toggle toggle-success toggle-sm"
                                                    checked={isLuarDaerah}
                                                    onChange={(e) => setIsLuarDaerah(e.target.checked)}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {petugasList.length > 0 && (
                                    <div className="mb-4">
                                        <h3 className="text-sm font-bold text-slate-800 mb-3">Rincian Pembiayaan Petugas</h3>
                                        <div className="space-y-4">
                                            {petugasList.map((p, idx) => (
                                                <fieldset key={idx} className="bg-slate-50 border border-slate-200 p-4 rounded-xl w-full relative pt-6">
                                                    <h4 className="absolute -top-2.5 left-3 bg-white border border-slate-200 px-3 py-1 rounded-md font-bold text-teal-700 text-xs shadow-2xs flex items-center gap-1.5">
                                                        <span className="material-symbols-outlined text-[14px]">person</span>
                                                        {p.nm_petugas}
                                                    </h4>

                                                    {/* TRANSPORT */}
                                                    {isLuarDaerah ? (
                                                        <div className="w-full flex flex-col gap-2 mb-3 bg-white p-3 rounded-lg border border-slate-100">
                                                            <div className="flex items-center justify-between mb-1">
                                                                <label className="text-xs font-bold text-slate-700">Rute Transportasi Luar Kota</label>
                                                                <button type="button" onClick={() => addTransportLuarRow(idx)} className="text-[11px] font-bold bg-slate-800 text-white px-2.5 py-1 rounded-md hover:bg-slate-700 transition-colors cursor-pointer">
                                                                    + Tambah Rute
                                                                </button>
                                                            </div>
                                                            {p.transports_luar.map((tl: any, tIdx: number) => (
                                                                <div key={tIdx} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 items-end bg-slate-50 p-2 rounded-lg border border-slate-200">
                                                                    <div className="flex flex-col min-w-0">
                                                                        <label className="text-[10px] font-bold text-slate-500 uppercase mb-0.5">Daerah</label>
                                                                        <input type="text" className="bg-white rounded-md border border-slate-200 py-1.5 px-2.5 focus:outline-none w-full text-xs" placeholder="Cth: Bali" value={tl.transport_name || ""} onChange={e => updateTransportLuar(idx, tIdx, "transport_name", e.target.value)} required />
                                                                    </div>
                                                                    <div className="flex flex-col min-w-0">
                                                                        <label className="text-[10px] font-bold text-slate-500 uppercase mb-0.5">Nilai (Rp)</label>
                                                                        <input type="number" className="bg-white rounded-md border border-slate-200 py-1.5 px-2.5 focus:outline-none w-full text-xs" placeholder="0" value={tl.transport_nilai || ""} onChange={e => updateTransportLuar(idx, tIdx, "transport_nilai", e.target.value)} required />
                                                                    </div>
                                                                    <div className="flex flex-col min-w-0">
                                                                        <label className="text-[10px] font-bold text-slate-500 uppercase mb-0.5">Lok. Awal</label>
                                                                        <input type="text" className="bg-white rounded-md border border-slate-200 py-1.5 px-2.5 focus:outline-none w-full text-xs" placeholder="Bandara Bizam" value={tl.lokasi_awal || ""} onChange={e => updateTransportLuar(idx, tIdx, "lokasi_awal", e.target.value)} required />
                                                                    </div>
                                                                    <div className="flex flex-col min-w-0">
                                                                        <label className="text-[10px] font-bold text-slate-500 uppercase mb-0.5">Lok. Tujuan</label>
                                                                        <input type="text" className="bg-white rounded-md border border-slate-200 py-1.5 px-2.5 focus:outline-none w-full text-xs" placeholder="Hotel ABC" value={tl.lokasi_tujuan || ""} onChange={e => updateTransportLuar(idx, tIdx, "lokasi_tujuan", e.target.value)} required />
                                                                    </div>
                                                                    <div className="flex flex-col min-w-0 relative">
                                                                        <label className="text-[10px] font-bold text-slate-500 uppercase mb-0.5">Kendaraan</label>
                                                                        <div className="flex gap-1.5 w-full">
                                                                            <div className="flex-1 min-w-0">
                                                                                <SearchableSelect
                                                                                    compact
                                                                                    options={[
                                                                                        { value: "Kendaraan Dinas", label: "Kendaraan Dinas" },
                                                                                        { value: "Kendaraan Umum", label: "Kendaraan Umum" },
                                                                                        { value: "Kendaraan Dinas dan Umum", label: "K. Dinas & Umum" },
                                                                                    ]}
                                                                                    value={tl.transport_ket_luar || ""}
                                                                                    onChange={(val) => updateTransportLuar(idx, tIdx, "transport_ket_luar", val)}
                                                                                    placeholder="-- Pilih --"
                                                                                    searchPlaceholder="Cari..."
                                                                                />
                                                                            </div>
                                                                            {p.transports_luar.length > 1 && (
                                                                                <button type="button" onClick={() => removeTransportLuarRow(idx, tIdx)} className="bg-red-50 text-red-500 hover:bg-red-100 rounded-md px-1.5 flex items-center justify-center shrink-0 border border-red-100 transition-colors cursor-pointer">
                                                                                    <span className="material-symbols-outlined text-[14px]">close</span>
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                                                            <div className="flex flex-col min-w-0">
                                                                <label className="mb-1 text-[10px] font-bold text-slate-500 uppercase">Nilai Transport (Rp)</label>
                                                                <input type="number" className="bg-white rounded-lg border border-slate-200 focus:border-teal-500 focus:outline-none py-1.5 px-3 text-slate-700 w-full text-xs" value={p.transport || ""} onChange={e => updateField(idx, "transport", e.target.value)} required />
                                                            </div>
                                                            <div className="flex flex-col min-w-0">
                                                                <label className="mb-1 text-[10px] font-bold text-slate-500 uppercase">Jenis Kendaraan</label>
                                                                <SearchableSelect
                                                                    compact
                                                                    options={[
                                                                        { value: "Kendaraan Dinas", label: "Kendaraan Dinas" },
                                                                        { value: "Kendaraan Umum", label: "Kendaraan Umum" },
                                                                        { value: "Kendaraan Dinas dan Umum", label: "Kendaraan Dinas dan Umum" },
                                                                    ]}
                                                                    value={p.transport_ket || ""}
                                                                    onChange={(val) => updateField(idx, "transport_ket", val)}
                                                                    placeholder="-- Pilih Kendaraan --"
                                                                    searchPlaceholder="Cari jenis kendaraan..."
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* UH & PENGINAPAN */}
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                        <div className="flex flex-col min-w-0">
                                                            <label className="mb-1 text-[10px] font-bold text-slate-500 uppercase">Uang Harian (Rp)</label>
                                                            <input type="number" className="bg-white rounded-lg border border-slate-200 focus:border-teal-500 focus:outline-none py-1.5 px-3 text-slate-700 w-full text-xs" value={p.uh || ""} onChange={e => updateField(idx, "uh", e.target.value)} required />
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <label className="mb-1 text-[10px] font-bold text-slate-500 uppercase">Keterangan UH</label>
                                                            <input type="text" className="bg-white rounded-lg border border-slate-200 focus:border-teal-500 focus:outline-none py-1.5 px-3 text-slate-700 w-full text-xs" value={p.uh_ket || ""} onChange={e => updateField(idx, "uh_ket", e.target.value)} placeholder="Opsional" />
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <label className="mb-1 text-[10px] font-bold text-slate-500 uppercase">Nilai Penginapan (Rp)</label>
                                                            <input type="number" className="bg-white rounded-lg border border-slate-200 focus:border-teal-500 focus:outline-none py-1.5 px-3 text-slate-700 w-full text-xs" value={p.penginapan || ""} onChange={e => updateField(idx, "penginapan", e.target.value)} />
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <label className="mb-1 text-[10px] font-bold text-slate-500 uppercase">Keterangan Penginapan</label>
                                                            <input type="text" className="bg-white rounded-lg border border-slate-200 focus:border-teal-500 focus:outline-none py-1.5 px-3 text-slate-700 w-full text-xs" value={p.penginapan_ket || ""} onChange={e => updateField(idx, "penginapan_ket", e.target.value)} placeholder="Nama Hotel/Penginapan" />
                                                        </div>
                                                    </div>
                                                </fieldset>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center gap-2.5 mt-4 pt-3.5 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={handleCloseForm}
                                        className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors text-xs cursor-pointer"
                                    >
                                        Batal &amp; Kembali
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="py-2 px-5 bg-[#0f172a] hover:bg-slate-800 text-white font-semibold rounded-lg transition-all flex items-center justify-center text-xs cursor-pointer"
                                    >
                                        {isSubmitting ? <span className="loading loading-spinner loading-xs"></span> : "Simpan Data Perjadin"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-5 w-full max-w-full overflow-hidden">
            <div className="max-w-[1400px] mx-auto">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
                    <h1 className="text-lg sm:text-xl font-bold text-slate-800">Manajemen Perjalanan Dinas</h1>
                    <Link
                        href="/e-sapa/perjadin/form"
                        className="bg-[#0f172a] hover:bg-slate-800 text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-all shadow-xs cursor-pointer"
                    >
                        <span className="material-symbols-outlined text-[16px]">add</span>
                        Tambah Perjadin
                    </Link>
                </div>

                <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 overflow-hidden flex flex-col">
                    {/* Toolbar Search & Filter */}
                    <div className="p-3 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-2.5 justify-between items-center">
                        <form onSubmit={handleSearchSubmit} className="flex items-center w-full sm:w-auto flex-1 max-w-md bg-[#f4f6f8] rounded-lg px-3 py-1.5">
                            <span className="material-symbols-outlined text-slate-400 text-[16px]">search</span>
                            <input
                                type="text"
                                placeholder="Cari berdasarkan nama kegiatan..."
                                className="bg-transparent border-none focus:outline-none focus:ring-0 text-xs w-full ml-2 text-slate-700 placeholder:text-slate-400"
                                value={searchInput || ""}
                                onChange={(e) => setSearchInput(e.target.value)}
                            />
                            <button type="submit" className="hidden">Submit</button>
                        </form>

                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <div className="flex items-center gap-1.5 bg-[#f4f6f8] rounded-lg px-2.5 py-1.5">
                                <span className="text-xs text-slate-500">Baris:</span>
                                <select
                                    className="bg-transparent border-none focus:outline-none text-xs font-semibold text-slate-700 cursor-pointer"
                                    value={perPage || "10"}
                                    onChange={(e) => {
                                        setPerPage(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                >
                                    <option value="5">5</option>
                                    <option value="10">10</option>
                                    <option value="25">25</option>
                                    <option value="50">50</option>
                                    <option value="100">100</option>
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={handleResetSearch}
                                className="bg-[#f4f6f8] hover:bg-slate-200 rounded-lg p-1.5 text-slate-600 transition-colors flex items-center justify-center tooltip cursor-pointer"
                                data-tip="Muat Ulang"
                            >
                                <span className="material-symbols-outlined text-[16px]">refresh</span>
                            </button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-xs whitespace-nowrap">
                            <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-600 font-bold text-[10px] uppercase tracking-wider">
                                <tr>
                                    <th className="px-3 py-2.5 text-center w-10">No</th>
                                    <th className="px-3 py-2.5 text-center w-28">Aksi</th>
                                    <th className="px-3 py-2.5">Tanggal Surat</th>
                                    <th className="px-3 py-2.5">Tanggal Tugas</th>
                                    <th className="px-3 py-2.5">MAK Kegiatan</th>
                                    <th className="px-3 py-2.5">Petugas</th>
                                    <th className="px-3 py-2.5">Maksud Tugas</th>
                                    <th className="px-3 py-2.5">Lokasi (ST)</th>
                                    <th className="px-3 py-2.5">Nama Daerah</th>
                                    <th className="px-3 py-2.5">Lokasi Awal</th>
                                    <th className="px-3 py-2.5">Lokasi Tujuan</th>
                                    <th className="px-3 py-2.5">Transport</th>
                                    <th className="px-3 py-2.5">Uang Harian</th>
                                    <th className="px-3 py-2.5">Penginapan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {loading ? (
                                    <tr>
                                        <td colSpan={14} className="px-4 py-8 text-center text-slate-400">
                                            <span className="loading loading-spinner loading-md text-teal-600"></span>
                                            <p className="mt-2 text-xs font-medium">Memuat data perjalanan dinas...</p>
                                        </td>
                                    </tr>
                                ) : perjadinData.length === 0 ? (
                                    <tr>
                                        <td colSpan={14} className="px-4 py-8 text-center text-slate-400">
                                            <p className="text-xs font-medium">Data perjalanan dinas tidak ditemukan.</p>
                                        </td>
                                    </tr>
                                ) : (
                                    perjadinData.map((item: any, index: number) => {
                                        const suratTugas = item.list_petugas?.surat_tugas;
                                        const tglSurat = suratTugas?.tanggal_surat ? dayjs(suratTugas.tanggal_surat).format('DD MMM YYYY') : '-';
                                        let tglTugas = '-';
                                        if (suratTugas?.tanggal_dari && suratTugas?.tanggal_sampai) {
                                            const tDari = dayjs(suratTugas.tanggal_dari).format('DD MMM YYYY');
                                            const tSampai = dayjs(suratTugas.tanggal_sampai).format('DD MMM YYYY');
                                            tglTugas = tDari === tSampai ? tDari : `${tDari} - ${tSampai}`;
                                        }
                                        const hasTransportLuar = item.transport_luar && item.transport_luar.length > 0;

                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/60 transition-colors align-top">
                                                <td className="px-3 py-2.5 text-center font-medium text-slate-400">{getStartingNumber() + index}</td>

                                                <td className="px-3 py-2.5 text-center">
                                                    <div className="inline-flex flex-nowrap items-center gap-0.5">
                                                        <button onClick={() => handleDownloadKwitansi(item.id)} className="p-1 text-slate-400 hover:text-cyan-600 hover:bg-cyan-50 rounded transition-colors tooltip tooltip-top cursor-pointer" data-tip="Unduh Kwitansi">
                                                            <span className="material-symbols-outlined text-[15px]">download</span>
                                                        </button>
                                                        <button onClick={() => handleDownloadNominatif(item.id)} className="p-1 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded transition-colors tooltip tooltip-top cursor-pointer" data-tip="Unduh Nominatif">
                                                            <span className="material-symbols-outlined text-[15px]">download</span>
                                                        </button>
                                                        <button onClick={() => handleOpenEdit(item)} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors tooltip tooltip-bottom cursor-pointer" data-tip="Edit">
                                                            <span className="material-symbols-outlined text-[15px]">edit_square</span>
                                                        </button>
                                                        <button onClick={() => handleDelete(item.id)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors tooltip tooltip-bottom cursor-pointer" data-tip="Hapus">
                                                            <span className="material-symbols-outlined text-[15px]">delete</span>
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5">
                                                    <div className="text-[10px] text-slate-500 inline-flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded">
                                                        <span className="material-symbols-outlined text-[11px]">edit_calendar</span>
                                                        {tglSurat}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5 font-medium text-slate-700">{tglTugas}</td>

                                                <td className="px-3 py-2.5">
                                                    <span className="inline-flex bg-[#eef2f6] text-slate-700 px-2 py-0.5 rounded text-[10px] font-semibold">
                                                        {suratTugas?.mak_kegiatan || '-'}
                                                    </span>
                                                </td>

                                                <td className="px-3 py-2.5 font-bold text-slate-800">{item.list_petugas?.petugas?.nm_petugas || '-'}</td>

                                                <td className="px-3 py-2.5">
                                                    <div className="whitespace-normal min-w-[180px] max-w-[240px] leading-snug text-slate-600 text-[11px]" title={suratTugas?.maksud_tugas}>
                                                        {suratTugas?.maksud_tugas || '-'}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5">
                                                    <span className="text-slate-700 font-medium inline-flex items-center gap-0.5">
                                                        <span className="material-symbols-outlined text-[13px] text-teal-600">location_on</span>
                                                        {suratTugas?.wilayah_tugas || '-'}
                                                    </span>
                                                </td>

                                                <td className="px-3 py-2.5">
                                                    <div className="flex flex-col gap-0.5 max-w-[120px]">
                                                        {hasTransportLuar
                                                            ? item.transport_luar.map((t: any, i: number) => <span key={i} className="text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded text-[10px] truncate" title={t.transport_name}>{t.transport_name}</span>)
                                                            : <span className="text-slate-400">-</span>}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5">
                                                    <div className="flex flex-col gap-0.5 max-w-[120px]">
                                                        {hasTransportLuar
                                                            ? item.transport_luar.map((t: any, i: number) => <span key={i} className="text-slate-600 truncate text-[11px]" title={t.lokasi_awal}>{t.lokasi_awal}</span>)
                                                            : <span className="text-slate-400">-</span>}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5">
                                                    <div className="flex flex-col gap-0.5 max-w-[120px]">
                                                        {hasTransportLuar
                                                            ? item.transport_luar.map((t: any, i: number) => <span key={i} className="text-slate-600 truncate text-[11px]" title={t.lokasi_tujuan}>{t.lokasi_tujuan}</span>)
                                                            : <span className="text-slate-400">-</span>}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5 font-semibold text-slate-800">
                                                    <div className="flex flex-col gap-0.5">
                                                        {hasTransportLuar
                                                            ? item.transport_luar.map((t: any, i: number) => <span key={i}>{formatRp(t.transport_nilai)}</span>)
                                                            : formatRp(item.transport)}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2.5 font-semibold text-slate-800">{formatRp(item.uh)}</td>
                                                <td className="px-3 py-2.5 font-semibold text-slate-800">{formatRp(item.penginapan)}</td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Footer */}
                    <div className="px-4 py-2.5 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center bg-white gap-2">
                        <span className="text-xs font-medium text-slate-500">
                            Menampilkan <span className="font-bold text-slate-800">{perjadinData.length > 0 ? currentTampilDari : 0}</span> s/d <span className="font-bold text-slate-800">{perjadinData.length > 0 ? currentTampilSampai : 0}</span> dari <span className="font-bold text-slate-800">{totalData}</span> data
                        </span>

                        {isPaginationValid && (
                            <div className="flex items-center gap-1">
                                {(paginationData?.meta?.links || paginationData?.links).map((link: any, i: number) => {
                                    const isPrev = link.label.includes('Previous') || link.label.includes('Sebelumnya');
                                    const isNext = link.label.includes('Next') || link.label.includes('Berikutnya');
                                    
                                    let displayLabel = link.label;
                                    if (isPrev) displayLabel = '< Sebelumnya';
                                    if (isNext) displayLabel = 'Berikutnya >';

                                    return (
                                        <button
                                            key={i}
                                            onClick={() => {
                                                if (link.url) fetchData(link.url);
                                            }}
                                            disabled={!link.url}
                                            className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                                                link.active 
                                                    ? 'bg-[#0f172a] text-white shadow-md' 
                                                    : 'bg-[#f4f6f8] text-slate-600 hover:bg-slate-200 border border-transparent'
                                            } ${!link.url ? 'opacity-50 cursor-not-allowed bg-transparent hover:bg-transparent' : ''}`}
                                            dangerouslySetInnerHTML={{ __html: displayLabel }}
                                        />
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirmId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-xl transform transition-all">
                        <div className="text-center">
                            <div className="w-16 h-16 rounded-full bg-red-100 mx-auto mb-4 flex items-center justify-center">
                                <span className="material-symbols-outlined text-red-500 text-3xl">warning</span>
                            </div>
                            <h3 className="text-xl font-bold text-slate-800 mb-2">Hapus Data?</h3>
                            <p className="text-slate-500 mb-6 text-sm">
                                Data yang dihapus tidak dapat dikembalikan. Apakah Anda yakin ingin melanjutkan?
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={executeDelete}
                                    className="flex-1 py-2.5 px-4 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl transition-colors"
                                >
                                    Ya, Hapus
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
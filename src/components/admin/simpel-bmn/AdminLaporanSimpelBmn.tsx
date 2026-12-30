"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import api from "@/utils/api";
import PaginationBar from "@/components/common/PaginationBar";
import { ChevronDown, FileDown, FileSpreadsheet, FileText, QrCode, RotateCcw, Search } from "lucide-react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const SIMPEL_URL = process.env.NEXT_PUBLIC_BACKEND_URL_SIMPEL_BMN;
const AUTH_URL = process.env.NEXT_PUBLIC_BACKEND_URL_AUTH;

interface KatuInfo {
    name: string;
    nip: string | null;
    signatureUrl: string | null;
}

interface PetugasOption {
    value: string;
    label: string;
}

function formatKatuName(rawName?: string, gelarDepan?: string | null, gelarBelakang?: string | null): string {
    if (!rawName) return "Kepala Bagian Tata Usaha";
    const gd = (gelarDepan || "").trim();
    const cleanGd = gd === "-" || gd.toLowerCase() === "null" ? "" : gd;
    const gb = (gelarBelakang || "").trim();
    const cleanGb = gb === "-" || gb.toLowerCase() === "null" ? "" : gb;
    return `${cleanGd ? cleanGd + " " : ""}${rawName}${cleanGb ? ", " + cleanGb : ""}`;
}

function buildSignatureUrl(sigPath?: string | null): string | null {
    if (!sigPath) return null;
    const trimmed = String(sigPath).trim();
    if (!trimmed || trimmed === "-" || trimmed.toLowerCase() === "null") return null;
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:image/")) {
        return trimmed;
    }
    const base = (AUTH_URL || "").replace(/\/$/, "");
    const cleanPath = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;
    return base ? `${base}/storage/${cleanPath}` : null;
}

async function loadImageDataUrl(url: string): Promise<string | null> {
    if (url.startsWith("data:image/")) return url;
    try {
        const resp = await fetch(url, { mode: "cors" });
        if (!resp.ok) return null;
        const blob = await resp.blob();
        return await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

const QUARTERS = [
    { value: "1", label: "Triwulan I (Jan - Mar)", startMonth: "01", endMonth: "03", endDay: "31" },
    { value: "2", label: "Triwulan II (Apr - Jun)", startMonth: "04", endMonth: "06", endDay: "30" },
    { value: "3", label: "Triwulan III (Jul - Sep)", startMonth: "07", endMonth: "09", endDay: "30" },
    { value: "4", label: "Triwulan IV (Okt - Des)", startMonth: "10", endMonth: "12", endDay: "31" },
];

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];

function formatDateId(dateStr: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatMonthId(ym: string): string {
    if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
    const [y, m] = ym.split("-").map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
    });
}

function getStatusTl(item: any): string {
    if (item.is_fixed === 1 || item.is_fixed === true) return "Selesai diperbaiki";
    if (item.is_fixed === 0 || item.is_fixed === false) return "Tidak dapat diperbaiki";
    const lastDispo = item.new_pemeliharaan?.disposisi_new_pemeliharaan?.[0];
    if (lastDispo?.status === "done") return "Selesai diperbaiki";
    if (lastDispo?.status === "rb") return "Rusak Berat (RB)";
    return "Belum ditentukan";
}

function getClosedAt(pemeliharaan: any): string | null {
    const dispos = pemeliharaan?.disposisi_new_pemeliharaan || [];
    const doneDispo = dispos.find((d: any) => d?.status === "done" || d?.status === "rb");
    if (doneDispo?.created_at) return doneDispo.created_at;
    if (pemeliharaan?.status === "closed" && pemeliharaan?.updated_at) {
        return pemeliharaan.updated_at;
    }
    return null;
}

export default function AdminLaporanSimpelBmn() {
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [total, setTotal] = useState(0);

    const [ticketInput, setTicketInput] = useState("");
    const [ticket, setTicket] = useState("");
    const [status, setStatus] = useState("");
    const [petugas, setPetugas] = useState("");
    const [periodMode, setPeriodMode] = useState<"month" | "quarter" | "range">("month");
    const [monthYear, setMonthYear] = useState(""); // format YYYY-MM
    const [quarter, setQuarter] = useState(""); // "1" | "2" | "3" | "4"
    const [quarterYear, setQuarterYear] = useState(String(new Date().getFullYear()));
    const [startDate, setStartDate] = useState(""); // format YYYY-MM-DD
    const [endDate, setEndDate] = useState(""); // format YYYY-MM-DD

    const [petugasOptions, setPetugasOptions] = useState<PetugasOption[]>([]);
    const [katuInfo, setKatuInfo] = useState<KatuInfo | null>(null);
    const [pdfMenuOpen, setPdfMenuOpen] = useState(false);
    const pdfMenuRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        let active = true;

        // Ambil data KATU untuk tanda tangan PDF
        api.get(`${AUTH_URL}/api/get-katu`)
            .then((res) => {
                if (!active || !res.data) return;
                const emp = res.data;
                const u = emp.user || {};
                const nipRaw = (emp.nip || "").trim();
                setKatuInfo({
                    name: formatKatuName(u.name, emp.gelar_depan, emp.gelar_belakang),
                    nip: nipRaw && nipRaw !== "-" ? nipRaw : null,
                    signatureUrl: buildSignatureUrl(u.signature_path),
                });
            })
            .catch(() => {});

        // Gabungkan daftar petugas dari SIMPEL-BMN & Auth-BPOM (deduplikasi berdasarkan nama)
        Promise.allSettled([
            api.get(`${SIMPEL_URL}/api/admin/petugas-options`),
            api.get(`${AUTH_URL}/api/get-petugas-bmn`),
        ]).then(([localRes, authRes]) => {
            if (!active) return;
            const byName = new Map<string, PetugasOption>();

            if (localRes.status === "fulfilled") {
                const list = Array.isArray(localRes.value.data?.data) ? localRes.value.data.data : [];
                list.forEach((u: any) => {
                    const name = String(u?.name || "").trim();
                    if (!name) return;
                    byName.set(name.toLowerCase(), { value: name, label: name });
                });
            }

            if (authRes.status === "fulfilled") {
                const list = Array.isArray(authRes.value.data) ? authRes.value.data : authRes.value.data?.data || [];
                list.forEach((emp: any) => {
                    const name = String(emp?.user?.name || "").trim();
                    const bidang = String(emp?.petugas_bmn?.name || "").trim();
                    if (!name) return;
                    const key = name.toLowerCase();
                    byName.set(key, {
                        value: name,
                        label: bidang ? `${name} (${bidang})` : name,
                    });
                });
            }

            setPetugasOptions(
                Array.from(byName.values()).sort((a, b) => a.label.localeCompare(b.label, "id"))
            );
        });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (pdfMenuRef.current && !pdfMenuRef.current.contains(e.target as Node)) {
                setPdfMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const buildFilterParams = useCallback(() => {
        const params: Record<string, string | number> = {};
        if (ticket) params.ticket = ticket;
        if (status) params.status = status;
        if (petugas) params.petugas = petugas;

        if (periodMode === "month" && monthYear && /^\d{4}-\d{2}$/.test(monthYear)) {
            const [y, m] = monthYear.split("-");
            params.year = Number(y);
            params.month = Number(m);
        } else if (periodMode === "quarter" && quarter) {
            const qObj = QUARTERS.find((q) => q.value === quarter);
            if (qObj && quarterYear) {
                params.start_date = `${quarterYear}-${qObj.startMonth}-01`;
                params.end_date = `${quarterYear}-${qObj.endMonth}-${qObj.endDay}`;
            }
        } else if (periodMode === "range") {
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;
        }

        return params;
    }, [ticket, status, petugas, periodMode, monthYear, quarter, quarterYear, startDate, endDate]);

    const getPeriodLabel = useCallback((): string | null => {
        if (periodMode === "month" && monthYear) {
            return `Periode: ${formatMonthId(monthYear)}`;
        }
        if (periodMode === "quarter" && quarter) {
            const qObj = QUARTERS.find((q) => q.value === quarter);
            return qObj ? `Periode: ${qObj.label} ${quarterYear}` : null;
        }
        if (periodMode === "range" && (startDate || endDate)) {
            if (startDate && endDate) {
                return startDate === endDate
                    ? `Tanggal: ${formatDateId(startDate)}`
                    : `Periode: ${formatDateId(startDate)} s/d ${formatDateId(endDate)}`;
            }
            if (startDate) return `Mulai: ${formatDateId(startDate)}`;
            if (endDate) return `Sampai: ${formatDateId(endDate)}`;
        }
        return null;
    }, [periodMode, monthYear, quarter, quarterYear, startDate, endDate]);

    const fetchLaporan = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get(`${SIMPEL_URL}/api/admin/laporan`, {
                params: {
                    page,
                    per_page: perPage,
                    ...buildFilterParams(),
                },
            });
            setItems(Array.isArray(res.data?.data) ? res.data.data : []);
            setTotal(Number(res.data?.total || 0));
        } catch (err) {
            console.error("Gagal memuat laporan:", err);
        } finally {
            setLoading(false);
        }
    }, [page, perPage, buildFilterParams]);

    useEffect(() => {
        fetchLaporan();
    }, [fetchLaporan]);

    const fetchAllForExport = async (): Promise<any[]> => {
        const res = await api.get(`${SIMPEL_URL}/api/admin/laporan`, {
            params: {
                export: 1,
                ...buildFilterParams(),
            },
        });
        return Array.isArray(res.data?.data) ? res.data.data : [];
    };

    const handleResetFilters = () => {
        setTicketInput("");
        setTicket("");
        setStatus("");
        setPetugas("");
        setPeriodMode("month");
        setMonthYear("");
        setQuarter("");
        setQuarterYear(String(new Date().getFullYear()));
        setStartDate("");
        setEndDate("");
        setPage(1);
    };

    const hasActiveFilter = Boolean(
        ticket ||
            status ||
            petugas ||
            (periodMode === "month" && monthYear) ||
            (periodMode === "quarter" && quarter) ||
            (periodMode === "range" && (startDate || endDate))
    );

    const handleExportExcel = async () => {
        setExporting(true);
        try {
            const rows = await fetchAllForExport();
            const sheetData = rows.map((item, idx) => ({
                No: idx + 1,
                Tiket: item.new_pemeliharaan?.code || "-",
                "Yang Mengajukan": item.new_pemeliharaan?.pelapor?.name || "-",
                "Kode Barang": item.barang?.kode || "-",
                NUP: item.barang?.nup ?? "-",
                "Nama Barang": item.barang?.nama || "-",
                Keluhan: item.keluhan || "-",
                Lokasi: item.lokasi || item.barang?.lokasi || "-",
                Petugas: item.new_pemeliharaan?.petugas?.name || "Belum ditentukan",
                "Status TL": getStatusTl(item),
                "Tanggal Pengajuan": item.new_pemeliharaan?.created_at
                    ? new Date(item.new_pemeliharaan.created_at).toLocaleString("id-ID")
                    : "-",
                "Tanggal Selesai": (() => {
                    const closedAt = getClosedAt(item.new_pemeliharaan);
                    return closedAt ? new Date(closedAt).toLocaleString("id-ID") : "-";
                })(),
                Status: (item.new_pemeliharaan?.status || "open").toUpperCase(),
            }));

            const ws = XLSX.utils.json_to_sheet(sheetData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Laporan SIMPEL-BMN");
            XLSX.writeFile(wb, `laporan-simpel-bmn-${new Date().toISOString().slice(0, 10)}.xlsx`);
        } finally {
            setExporting(false);
        }
    };

    const handleExportPdf = async (pdfMode: "normal" | "srikandi") => {
        setPdfMenuOpen(false);
        setExporting(true);
        try {
            const rows = await fetchAllForExport();
            const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
            doc.setFont("helvetica", "bold");
            doc.setFontSize(13);
            doc.text("LAPORAN PEMELIHARAAN BMN — SIMPEL-BMN", 14, 15);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(9);
            const filterSummary = [
                "BBPOM di Mataram",
                getPeriodLabel(),
                petugas ? `Petugas: ${petugas === "unassigned" ? "Belum ditentukan" : petugas}` : null,
                status ? `Status: ${status.toUpperCase()}` : null,
                `Total: ${rows.length} item`,
            ]
                .filter(Boolean)
                .join("  •  ");
            doc.text(filterSummary, 14, 21);

            autoTable(doc, {
                startY: 25,
                head: [[
                    "No",
                    "Tiket",
                    "Pelapor",
                    "Kode",
                    "NUP",
                    "Nama Barang",
                    "Keluhan",
                    "Petugas",
                    "Status TL",
                    "Tgl Pengajuan",
                    "Tgl Selesai",
                    "Status",
                ]],
                body: rows.map((item, idx) => {
                    const closedAt = getClosedAt(item.new_pemeliharaan);
                    return [
                        String(idx + 1),
                        item.new_pemeliharaan?.code || "-",
                        item.new_pemeliharaan?.pelapor?.name || "-",
                        item.barang?.kode || "-",
                        String(item.barang?.nup ?? "-"),
                        item.barang?.nama || "-",
                        item.keluhan || "-",
                        item.new_pemeliharaan?.petugas?.name || "Belum ditentukan",
                        getStatusTl(item),
                        item.new_pemeliharaan?.created_at
                            ? new Date(item.new_pemeliharaan.created_at).toLocaleDateString("id-ID")
                            : "-",
                        closedAt ? new Date(closedAt).toLocaleDateString("id-ID") : "-",
                        (item.new_pemeliharaan?.status || "open").toUpperCase(),
                    ];
                }),
                styles: { fontSize: 7.5, cellPadding: 2 },
                headStyles: { fillColor: [13, 148, 136], textColor: 255 },
            });

            // Blok Tanda Tangan KATU di bawah bagian kanan
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const lastY = (doc as any).lastAutoTable?.finalY ?? 40;
            const sigBlockHeight = 52;
            let sigY = lastY + 12;

            if (sigY + sigBlockHeight > pageHeight - 10) {
                doc.addPage();
                sigY = 22;
            }

            const sigX = pageWidth - 88;
            const todayText = new Date().toLocaleDateString("id-ID", {
                timeZone: "Asia/Makassar",
                day: "numeric",
                month: "long",
                year: "numeric",
            });

            doc.setFontSize(9.5);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(30);
            doc.text(`Mataram, ${todayText}`, sigX, sigY);
            doc.text("Mengetahui,", sigX, sigY + 5.5);
            doc.text("Kepala Bagian Tata Usaha", sigX, sigY + 10.5);

            if (pdfMode === "srikandi") {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(9.5);
                doc.setTextColor(0);
                doc.text("${ttd_pengirim}", sigX + 8, sigY + 24);
            } else if (katuInfo?.signatureUrl) {
                const sigDataUrl = await loadImageDataUrl(katuInfo.signatureUrl);
                if (sigDataUrl) {
                    try {
                        const fmt =
                            sigDataUrl.includes("image/jpeg") || sigDataUrl.includes("image/jpg") ? "JPEG" : "PNG";
                        doc.addImage(sigDataUrl, fmt, sigX, sigY + 13, 36, 17);
                    } catch {
                        // biarkan ruang tanda tangan kosong jika gagal render gambar
                    }
                }
            }

            const nameY = pdfMode === "srikandi" ? sigY + 37 : sigY + 34;
            const katuName = katuInfo?.name || "Kepala Bagian Tata Usaha";
            doc.setFont("helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(0);
            doc.text(katuName, sigX, nameY);

            const nameWidth = doc.getTextWidth(katuName);
            doc.setDrawColor(60);
            doc.setLineWidth(0.3);
            doc.line(sigX, nameY + 1.2, sigX + Math.max(nameWidth, 55), nameY + 1.2);

            if (katuInfo?.nip) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(8.5);
                doc.setTextColor(60);
                doc.text(`NIP. ${katuInfo.nip}`, sigX, nameY + 5.5);
            }

            const suffix = pdfMode === "srikandi" ? "-srikandi" : "";
            doc.save(`laporan-simpel-bmn-${new Date().toISOString().slice(0, 10)}${suffix}.pdf`);
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-lg font-extrabold text-slate-900 uppercase">
                        Laporan Pemeliharaan BMN
                    </h2>
                    <p className="text-xs text-slate-500">
                        Rekap detail pemeliharaan per aset BMN sesuai format laporan Laravel SIMPEL-BMN.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={exporting || total === 0}
                        onClick={handleExportExcel}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition disabled:opacity-50 cursor-pointer"
                    >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Download xlsx
                    </button>

                    <div className="relative" ref={pdfMenuRef}>
                        <button
                            type="button"
                            disabled={exporting || total === 0}
                            onClick={() => setPdfMenuOpen((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#005baa] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#00448a] transition disabled:opacity-50 cursor-pointer"
                        >
                            <FileDown className="h-3.5 w-3.5" />
                            <span>{exporting ? "Memproses..." : "Ekspor PDF"}</span>
                            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${pdfMenuOpen ? "rotate-180" : ""}`} />
                        </button>

                        {pdfMenuOpen && (
                            <div className="absolute right-0 mt-1.5 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-30">
                                <button
                                    type="button"
                                    onClick={() => handleExportPdf("normal")}
                                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
                                >
                                    <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-semibold text-slate-800">PDF</div>
                                        <div className="text-[10px] text-slate-500">TTD dari data profil KATU</div>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleExportPdf("srikandi")}
                                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
                                >
                                    <QrCode className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                                    <div>
                                        <div className="text-xs font-semibold text-slate-800">PDF Srikandi</div>
                                        <div className="text-[10px] text-slate-500">Format barcode TTE Srikandi</div>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
                {/* Filter Toolbar terbuka langsung (Status, Petugas, Periode Bulan/Triwulan/Rentang Tanggal, Pencarian) */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setPage(1);
                        setTicket(ticketInput.trim());
                    }}
                    className="p-4 border-b border-slate-100 space-y-3"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
                        <div className="lg:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Status
                            </label>
                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none cursor-pointer"
                            >
                                <option value="">Semua Status</option>
                                <option value="open">Open (Proses)</option>
                                <option value="closed">Closed (Selesai)</option>
                            </select>
                        </div>

                        <div className="lg:col-span-3">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Petugas
                            </label>
                            <select
                                value={petugas}
                                onChange={(e) => {
                                    setPetugas(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none cursor-pointer"
                            >
                                <option value="">Semua Petugas</option>
                                <option value="unassigned">Belum Ditentukan</option>
                                {petugasOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="lg:col-span-5">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Cari Tiket / Barang / Pelapor
                            </label>
                            <div className="relative">
                                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={ticketInput}
                                    onChange={(e) => setTicketInput(e.target.value)}
                                    placeholder="Kode tiket, nama barang, atau pelapor..."
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-teal-500 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="lg:col-span-2 flex items-center gap-1.5">
                            <button
                                type="submit"
                                className="flex-1 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 transition cursor-pointer"
                            >
                                Cari
                            </button>
                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    title="Reset Filter"
                                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 p-2 text-slate-600 transition cursor-pointer"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Baris Filter Periode: Per Bulan / Triwulan / Rentang Tanggal */}
                    <div className="flex flex-wrap items-end gap-2.5 pt-2.5 border-t border-slate-100">
                        <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Filter Periode (Tgl Selesai)
                            </label>
                            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-semibold">
                                {[
                                    { id: "month", label: "Per Bulan" },
                                    { id: "quarter", label: "Triwulan" },
                                    { id: "range", label: "Rentang Tanggal" },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => {
                                            setPeriodMode(tab.id as "month" | "quarter" | "range");
                                            setPage(1);
                                        }}
                                        className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                                            periodMode === tab.id
                                                ? "bg-white text-teal-700 shadow-2xs"
                                                : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {periodMode === "month" && (
                            <div className="min-w-[180px]">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                    Pilih Bulan
                                </label>
                                <input
                                    type="month"
                                    value={monthYear}
                                    onChange={(e) => {
                                        setMonthYear(e.target.value);
                                        setPage(1);
                                    }}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none"
                                />
                            </div>
                        )}

                        {periodMode === "quarter" && (
                            <>
                                <div className="min-w-[200px]">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                        Pilih Triwulan
                                    </label>
                                    <select
                                        value={quarter}
                                        onChange={(e) => {
                                            setQuarter(e.target.value);
                                            setPage(1);
                                        }}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none cursor-pointer"
                                    >
                                        <option value="">Semua Triwulan</option>
                                        {QUARTERS.map((q) => (
                                            <option key={q.value} value={q.value}>
                                                {q.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="min-w-[100px]">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                        Tahun
                                    </label>
                                    <select
                                        value={quarterYear}
                                        onChange={(e) => {
                                            setQuarterYear(e.target.value);
                                            setPage(1);
                                        }}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none cursor-pointer"
                                    >
                                        {YEAR_OPTIONS.map((y) => (
                                            <option key={y} value={y}>
                                                {y}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </>
                        )}

                        {periodMode === "range" && (
                            <>
                                <div className="min-w-[160px]">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                        Dari Tanggal
                                    </label>
                                    <input
                                        type="date"
                                        value={startDate}
                                        max={endDate || undefined}
                                        onChange={(e) => {
                                            setStartDate(e.target.value);
                                            setPage(1);
                                        }}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none"
                                    />
                                </div>
                                <div className="min-w-[160px]">
                                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                        Sampai Tanggal
                                    </label>
                                    <input
                                        type="date"
                                        value={endDate}
                                        min={startDate || undefined}
                                        onChange={(e) => {
                                            setEndDate(e.target.value);
                                            setPage(1);
                                        }}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:border-teal-500 focus:outline-none"
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </form>

                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs min-w-[1040px]">
                        <thead>
                            <tr className="bg-slate-100 text-slate-600 uppercase text-[11px] font-bold border-b-2 border-teal-500 text-center">
                                <th className="px-3 py-3">No</th>
                                <th className="px-3 py-3">Tiket</th>
                                <th className="px-3 py-3 text-left">Yang Mengajukan</th>
                                <th className="px-3 py-3">Kode Barang</th>
                                <th className="px-3 py-3">NUP</th>
                                <th className="px-3 py-3 text-left">Nama Barang</th>
                                <th className="px-3 py-3 text-left">Keluhan</th>
                                <th className="px-3 py-3">Petugas</th>
                                <th className="px-3 py-3">Status TL</th>
                                <th className="px-3 py-3">Tgl Pengajuan</th>
                                <th className="px-3 py-3">Tgl Selesai</th>
                                <th className="px-3 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={12} className="px-4 py-10 text-center text-slate-400">
                                        Memuat laporan...
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className="px-4 py-10 text-center text-slate-400 italic">
                                        Tidak ada data laporan.
                                    </td>
                                </tr>
                            ) : (
                                items.map((item, idx) => {
                                    const tl = getStatusTl(item);
                                    const st = item.new_pemeliharaan?.status || "open";
                                    const closedAt = getClosedAt(item.new_pemeliharaan);
                                    return (
                                        <tr key={item.id} className="odd:bg-slate-50/60 hover:bg-slate-100/80">
                                            <td className="px-3 py-2.5 text-center text-slate-500">
                                                {(page - 1) * perPage + idx + 1}
                                            </td>
                                            <td className="px-3 py-2.5 text-center font-mono font-bold text-[#005baa]">
                                                {item.new_pemeliharaan?.code || "-"}
                                            </td>
                                            <td className="px-3 py-2.5 font-semibold text-slate-800">
                                                {item.new_pemeliharaan?.pelapor?.name || "-"}
                                            </td>
                                            <td className="px-3 py-2.5 text-center font-mono text-slate-700">
                                                {item.barang?.kode || "-"}
                                            </td>
                                            <td className="px-3 py-2.5 text-center tabular-nums">
                                                {item.barang?.nup ?? "-"}
                                            </td>
                                            <td className="px-3 py-2.5 font-semibold text-slate-900">
                                                {item.barang?.nama || "-"}
                                            </td>
                                            <td className="px-3 py-2.5 text-slate-600 max-w-xs">
                                                {item.keluhan || "-"}
                                            </td>
                                            <td className="px-3 py-2.5 text-center text-slate-700">
                                                {item.new_pemeliharaan?.petugas?.name || (
                                                    <span className="text-rose-500 text-[11px]">Belum ditentukan</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-center">
                                                <span
                                                    className={
                                                        tl === "Belum ditentukan"
                                                            ? "text-rose-500 text-[11px]"
                                                            : "font-semibold text-slate-700"
                                                    }
                                                >
                                                    {tl}
                                                </span>
                                            </td>
                                            <td className="px-3 py-2.5 text-center whitespace-nowrap text-slate-500">
                                                {item.new_pemeliharaan?.created_at
                                                    ? new Date(item.new_pemeliharaan.created_at).toLocaleString("id-ID", {
                                                          day: "2-digit",
                                                          month: "2-digit",
                                                          year: "2-digit",
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      })
                                                    : "-"}
                                            </td>
                                            <td className="px-3 py-2.5 text-center whitespace-nowrap text-slate-600">
                                                {closedAt ? (
                                                    <span className="font-medium text-emerald-700">
                                                        {new Date(closedAt).toLocaleString("id-ID", {
                                                            day: "2-digit",
                                                            month: "2-digit",
                                                            year: "2-digit",
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2.5 text-center">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                                        st === "closed"
                                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                            : "bg-amber-50 text-amber-700 border border-amber-200"
                                                    }`}
                                                >
                                                    {st}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <PaginationBar
                    currentPage={page}
                    totalItems={total}
                    perPage={perPage}
                    onPageChange={setPage}
                    onPerPageChange={(n) => {
                        setPerPage(n);
                        setPage(1);
                    }}
                    perPageOptions={[10, 25, 50, 100]}
                    itemLabel="laporan"
                />
            </div>
        </div>
    );
}

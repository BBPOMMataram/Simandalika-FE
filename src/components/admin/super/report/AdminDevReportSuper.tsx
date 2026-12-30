"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertTriangle,
    ChevronDown,
    ExternalLink,
    FileDown,
    FileText,
    FolderGit2,
    GitCommitHorizontal,
    Lock,
    QrCode,
    RefreshCw,
    RotateCcw,
    Search,
    Users,
} from "lucide-react";
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import api from "@/utils/axios";

interface RepoItem {
    id: number | null;
    name: string;
    full_name: string;
    private: boolean;
    archived: boolean;
    default_branch: string;
    description: string | null;
    language: string | null;
    html_url: string;
    pushed_at: string | null;
}

interface CommitItem {
    sha: string;
    short_sha: string;
    repo: string;
    title: string;
    message: string;
    author_name: string;
    author_login: string | null;
    author_email: string | null;
    author_avatar: string | null;
    date: string | null;
    html_url: string;
}

interface AuthorOption {
    key: string;
    name: string;
    login: string | null;
}

interface RepoSummary {
    repo: string;
    count: number;
    html_url: string;
}

interface AuthorSummary {
    key: string;
    name: string;
    login: string | null;
    avatar: string | null;
    count: number;
}

interface DaySummary {
    date: string;
    label: string;
    count: number;
}

interface DevReportResponse {
    org: string;
    month: string;
    repo: string;
    token_configured: boolean;
    rate_limit_remaining: number | null;
    error: string | null;
    repos: RepoItem[];
    authors: AuthorOption[];
    commits: CommitItem[];
    summary: {
        total_commits: number;
        active_repos: number;
        contributors_count: number;
        by_repo: RepoSummary[];
        by_author: AuthorSummary[];
        by_day: DaySummary[];
    };
    fetched_at: string | null;
}

interface KatuInfo {
    name: string;
    nip: string | null;
    jabatan: string;
    signatureUrl: string | null;
}

const AUTH_URL = process.env.NEXT_PUBLIC_BACKEND_URL_AUTH;
const PAGE_SIZE = 20;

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

function getCurrentMonth(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
}

function formatMonthLabel(ym: string): string {
    if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

function formatDateTimeWita(iso?: string | null): string {
    if (!iso) return "-";
    try {
        return new Date(iso).toLocaleString("id-ID", {
            timeZone: "Asia/Makassar",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return iso;
    }
}

export default function AdminDevReportSuper() {
    const [month, setMonth] = useState<string>(getCurrentMonth());
    const [selectedRepo, setSelectedRepo] = useState<string>("all");
    const [selectedAuthor, setSelectedAuthor] = useState<string>("");
    const [searchInput, setSearchInput] = useState<string>("");
    const [activeSearch, setActiveSearch] = useState<string>("");
    const [summaryTab, setSummaryTab] = useState<"repo" | "author">("repo");
    const [page, setPage] = useState<number>(1);
    const [pdfMenuOpen, setPdfMenuOpen] = useState<boolean>(false);
    const [exportingPdf, setExportingPdf] = useState<boolean>(false);
    const pdfMenuRef = useRef<HTMLDivElement | null>(null);

    const [data, setData] = useState<DevReportResponse | null>(null);
    const [katuInfo, setKatuInfo] = useState<KatuInfo | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        api.get(`${AUTH_URL}/api/get-katu`)
            .then((res) => {
                if (!active || !res.data) return;
                const emp = res.data;
                const user = emp.user || {};
                const fullName = formatKatuName(user.name, emp.gelar_depan, emp.gelar_belakang);
                const nipRaw = (emp.nip || "").trim();
                setKatuInfo({
                    name: fullName,
                    nip: nipRaw && nipRaw !== "-" ? nipRaw : null,
                    jabatan: (emp.jabatan || "").trim() || "Kepala Bagian Tata Usaha",
                    signatureUrl: buildSignatureUrl(user.signature_path),
                });
            })
            .catch(() => {
                // fallback jika endpoint get-katu tidak tersedia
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

    const loadReport = useCallback(
        async (forceRefresh = false) => {
            if (forceRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }
            setFetchError(null);

            try {
                const params = new URLSearchParams({
                    month,
                    repo: selectedRepo,
                });
                if (selectedAuthor) params.set("author", selectedAuthor);
                if (activeSearch) params.set("search", activeSearch);
                if (forceRefresh) params.set("refresh", "1");

                const res = await api.get<DevReportResponse>(
                    `${AUTH_URL}/api/super/dev-report/commits?${params.toString()}`
                );
                setData(res.data);
                setPage(1);
            } catch (err: any) {
                console.error("Gagal memuat Dev Report:", err);
                setFetchError(
                    err?.response?.data?.message ||
                        "Gagal memuat laporan commit GitHub. Pastikan server Auth-BPOM aktif."
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [month, selectedRepo, selectedAuthor, activeSearch]
    );

    useEffect(() => {
        loadReport(false);
    }, [loadReport]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveSearch(searchInput.trim());
    };

    const handleResetFilters = () => {
        setMonth(getCurrentMonth());
        setSelectedRepo("all");
        setSelectedAuthor("");
        setSearchInput("");
        setActiveSearch("");
        setPage(1);
    };

    const commits = data?.commits || [];
    const totalPages = Math.max(1, Math.ceil(commits.length / PAGE_SIZE));
    const pagedCommits = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return commits.slice(start, start + PAGE_SIZE);
    }, [commits, page]);

    const topRepo = data?.summary?.by_repo?.[0] || null;
    const maxRepoCount = topRepo?.count || 1;
    const maxAuthorCount = data?.summary?.by_author?.[0]?.count || 1;

    const handleExportPdf = async (mode: "normal" | "srikandi") => {
        if (!commits.length || exportingPdf) return;
        setPdfMenuOpen(false);
        setExportingPdf(true);

        try {
            const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
            const orgName = data?.org || "BBPOMMataram";
            const monthText = formatMonthLabel(month);
            const repoText = selectedRepo === "all" ? "Semua Repository" : selectedRepo;

            doc.setFontSize(14);
            doc.setFont("helvetica", "bold");
            doc.text(`Dev Report — Riwayat Commit GitHub (${orgName})`, 14, 15);

            doc.setFontSize(9.5);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(80);
            doc.text(
                `Periode: ${monthText}   |   Repository: ${repoText}   |   Total Commit: ${commits.length}   |   Kontributor: ${data?.summary?.contributors_count ?? 0}`,
                14,
                21
            );
            doc.setTextColor(0);

            autoTable(doc, {
                startY: 26,
                head: [["No", "Tanggal (WITA)", "Repository", "Pesan Commit"]],
                body: commits.map((c, idx) => [
                    String(idx + 1),
                    formatDateTimeWita(c.date),
                    c.repo,
                    c.title,
                ]),
                styles: { fontSize: 8.5, cellPadding: 2.4, overflow: "linebreak" },
                headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
                columnStyles: {
                    0: { cellWidth: 12, halign: "center" },
                    1: { cellWidth: 38 },
                    2: { cellWidth: 46 },
                    3: { cellWidth: "auto" },
                },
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

            const sigX = pageWidth - 88; // margin kanan ~14mm, lebar blok ~74mm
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
            doc.text(katuInfo?.jabatan || "Kepala Bagian Tata Usaha", sigX, sigY + 10.5);

            if (mode === "srikandi") {
                // Placeholder resmi Srikandi (${ttd_pengirim}) sama seperti laporan E-SAPA
                doc.setFont("helvetica", "normal");
                doc.setFontSize(9.5);
                doc.setTextColor(0);
                doc.text("${ttd_pengirim}", sigX + 8, sigY + 24);
            } else if (katuInfo?.signatureUrl) {
                // Format biasa: sisipkan gambar TTD dari data profil Auth-BPOM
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

            const nameY = mode === "srikandi" ? sigY + 37 : sigY + 34;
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

            const suffix = mode === "srikandi" ? "-srikandi" : "";
            doc.save(`dev-report-${orgName}-${month}-${selectedRepo}${suffix}.pdf`);
        } finally {
            setExportingPdf(false);
        }
    };

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h2 className="text-xl font-bold text-slate-900">Dev Report — GitHub Commit</h2>
                        <a
                            href={`https://github.com/${data?.org || "BBPOMMataram"}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                        >
                            <span>@{data?.org || "BBPOMMataram"}</span>
                            <ExternalLink className="w-3 h-3" />
                        </a>
                        {data?.rate_limit_remaining !== null && data?.rate_limit_remaining !== undefined && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                API Kuota: {data.rate_limit_remaining}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                        Rekap aktivitas commit tim pengembang pada organisasi GitHub BBPOM di Mataram per bulan dan repository.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => loadReport(true)}
                        disabled={refreshing || loading}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                        <span>Refresh</span>
                    </button>

                    <div className="relative" ref={pdfMenuRef}>
                        <button
                            type="button"
                            onClick={() => setPdfMenuOpen((prev) => !prev)}
                            disabled={!commits.length || exportingPdf}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
                        >
                            <FileDown className="w-3.5 h-3.5" />
                            <span>{exportingPdf ? "Membuat PDF..." : "Ekspor PDF"}</span>
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${pdfMenuOpen ? "rotate-180" : ""}`} />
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

            {/* Banner jika GITHUB_TOKEN belum terkonfigurasi atau ada error */}
            {data && !data.token_configured && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-amber-900">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                        <p className="font-bold text-amber-900">GITHUB_TOKEN belum dikonfigurasi di backend Auth-BPOM</p>
                        <p className="text-amber-800 mt-0.5">
                            Tanpa token, GitHub API hanya dapat membaca repository <strong>publik</strong> dengan batas 60 request/jam.
                            Tambahkan <code className="px-1 py-0.5 bg-amber-100 rounded font-mono">GITHUB_TOKEN</code> (Fine-grained / Classic PAT dengan akses <em>Contents: Read-only</em> &amp; <em>Metadata: Read-only</em> pada organisasi <strong>{data.org}</strong>) di file <code className="px-1 py-0.5 bg-amber-100 rounded font-mono">.env</code> Auth-BPOM agar seluruh repository private ikut terbaca.
                        </p>
                    </div>
                </div>
            )}

            {(fetchError || data?.error) && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3 text-red-900">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div className="text-xs">
                        <p className="font-bold">Terjadi kendala saat mengambil data dari GitHub</p>
                        <p className="text-red-700 mt-0.5">{fetchError || data?.error}</p>
                    </div>
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Commit</span>
                        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <GitCommitHorizontal className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900">
                        {loading ? "..." : (data?.summary?.total_commits ?? 0).toLocaleString("id-ID")}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{formatMonthLabel(month)}</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Repo Aktif</span>
                        <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                            <FolderGit2 className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900">
                        {loading ? "..." : data?.summary?.active_repos ?? 0}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                        dari {data?.repos?.length ?? 0} repository org
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Kontributor</span>
                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <Users className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900">
                        {loading ? "..." : data?.summary?.contributors_count ?? 0}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Developer aktif bulan ini</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
                    <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Repo Teraktif</span>
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <FolderGit2 className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900 truncate mt-1" title={topRepo?.repo || "-"}>
                        {loading ? "..." : topRepo?.repo || "-"}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                        {topRepo ? `${topRepo.count} commit` : "Belum ada aktivitas"}
                    </p>
                </div>
            </div>

            {/* Chart & Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Daily Commit Bar Chart */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <h3 className="text-sm font-bold text-slate-800">Aktivitas Commit Harian</h3>
                            <p className="text-[11px] text-slate-500">{formatMonthLabel(month)} (WITA)</p>
                        </div>
                    </div>
                    {loading ? (
                        <div className="h-[220px] flex items-center justify-center">
                            <span className="loading loading-spinner loading-md text-bpom-blue"></span>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={data?.summary?.by_day || []}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="label" fontSize={10} tickLine={false} stroke="#64748b" />
                                <YAxis allowDecimals={false} fontSize={10} tickLine={false} stroke="#64748b" width={28} />
                                <Tooltip
                                    formatter={(val: any) => [`${val} commit`, "Jumlah"]}
                                    labelFormatter={(label) => `Tanggal ${label} (${formatMonthLabel(month)})`}
                                />
                                <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>

                {/* Breakdown per Repo / Author */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-slate-800">Distribusi Commit</h3>
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
                            <button
                                type="button"
                                onClick={() => setSummaryTab("repo")}
                                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                                    summaryTab === "repo"
                                        ? "bg-white text-slate-900 shadow-2xs"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                Per Repo
                            </button>
                            <button
                                type="button"
                                onClick={() => setSummaryTab("author")}
                                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                                    summaryTab === "author"
                                        ? "bg-white text-slate-900 shadow-2xs"
                                        : "text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                Per Developer
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2.5 overflow-y-auto max-h-[220px] pr-1 flex-1">
                        {loading ? (
                            <div className="h-[180px] flex items-center justify-center">
                                <span className="loading loading-spinner loading-md text-bpom-blue"></span>
                            </div>
                        ) : summaryTab === "repo" ? (
                            (data?.summary?.by_repo || []).length > 0 ? (
                                (data?.summary?.by_repo || []).map((item) => (
                                    <button
                                        key={item.repo}
                                        type="button"
                                        onClick={() => setSelectedRepo(item.repo)}
                                        className="w-full text-left group cursor-pointer"
                                        title={`Filter berdasarkan repo ${item.repo}`}
                                    >
                                        <div className="flex items-center justify-between text-xs mb-1">
                                            <span className="font-semibold text-slate-700 group-hover:text-teal-700 truncate pr-2">
                                                {item.repo}
                                            </span>
                                            <span className="font-bold text-slate-900 shrink-0">
                                                {item.count}
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                            <div
                                                className="bg-teal-600 h-full rounded-full transition-all"
                                                style={{ width: `${Math.max(4, (item.count / maxRepoCount) * 100)}%` }}
                                            />
                                        </div>
                                    </button>
                                ))
                            ) : (
                                <p className="text-xs text-slate-400 text-center py-10">Belum ada commit pada periode ini.</p>
                            )
                        ) : (data?.summary?.by_author || []).length > 0 ? (
                            (data?.summary?.by_author || []).map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => setSelectedAuthor(selectedAuthor === item.key ? "" : item.key)}
                                    className="w-full text-left group cursor-pointer"
                                    title={`Filter berdasarkan kontributor ${item.name}`}
                                >
                                    <div className="flex items-center justify-between text-xs mb-1 gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            {item.avatar ? (
                                                <img
                                                    src={item.avatar}
                                                    alt={item.name}
                                                    className="w-5 h-5 rounded-full object-cover shrink-0 border border-slate-200"
                                                />
                                            ) : (
                                                <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold flex items-center justify-center shrink-0">
                                                    {item.name.slice(0, 1).toUpperCase()}
                                                </div>
                                            )}
                                            <span className="font-semibold text-slate-700 group-hover:text-blue-700 truncate">
                                                {item.name}
                                                {item.login ? (
                                                    <span className="text-slate-400 font-normal ml-1">@{item.login}</span>
                                                ) : null}
                                            </span>
                                        </div>
                                        <span className="font-bold text-slate-900 shrink-0">{item.count}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                        <div
                                            className="bg-blue-600 h-full rounded-full transition-all"
                                            style={{ width: `${Math.max(4, (item.count / maxAuthorCount) * 100)}%` }}
                                        />
                                    </div>
                                </button>
                            ))
                        ) : (
                            <p className="text-xs text-slate-400 text-center py-10">Belum ada kontributor pada periode ini.</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Commit Table + Filter Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h3 className="text-sm font-bold text-slate-800">Daftar Riwayat Commit</h3>
                        <p className="text-[11px] text-slate-500">
                            Menampilkan {commits.length} commit untuk{" "}
                            <span className="font-semibold text-slate-700">
                                {selectedRepo === "all" ? "Semua Repository" : selectedRepo}
                            </span>{" "}
                            pada <span className="font-semibold text-slate-700">{formatMonthLabel(month)}</span>
                        </p>
                    </div>
                    {data?.fetched_at && (
                        <span className="text-[11px] text-slate-400">
                            Diperbarui: {formatDateTimeWita(data.fetched_at)} WITA
                        </span>
                    )}
                </div>

                {/* Filter Bar menyatu di atas tabel */}
                <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-100">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                        <div className="lg:col-span-3">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Bulan
                            </label>
                            <input
                                type="month"
                                value={month}
                                onChange={(e) => setMonth(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:border-bpom-blue focus:outline-none text-slate-800"
                            />
                        </div>

                        <div className="lg:col-span-3">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Repository
                            </label>
                            <select
                                value={selectedRepo}
                                onChange={(e) => {
                                    setSelectedRepo(e.target.value);
                                    setSelectedAuthor("");
                                }}
                                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:border-bpom-blue focus:outline-none text-slate-800 cursor-pointer"
                            >
                                <option value="all">
                                    Semua Repository ({data?.repos?.length || 0})
                                </option>
                                {(data?.repos || []).map((r) => (
                                    <option key={r.name} value={r.name}>
                                        {r.name} {r.private ? "(Private)" : "(Public)"}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="lg:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Kontributor
                            </label>
                            <select
                                value={selectedAuthor}
                                onChange={(e) => setSelectedAuthor(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:border-bpom-blue focus:outline-none text-slate-800 cursor-pointer"
                            >
                                <option value="">Semua Kontributor</option>
                                {(data?.authors || []).map((a) => (
                                    <option key={a.key} value={a.key}>
                                        {a.name} {a.login ? `(@${a.login})` : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <form onSubmit={handleSearchSubmit} className="lg:col-span-3">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                                Cari Pesan / Hash
                            </label>
                            <div className="relative">
                                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    placeholder="Cari pesan commit / SHA..."
                                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:border-bpom-blue focus:outline-none text-slate-800 placeholder:text-slate-400"
                                />
                            </div>
                        </form>

                        <div className="lg:col-span-1 flex justify-end">
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                title="Reset Filter"
                                className="w-full lg:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span className="lg:hidden">Reset</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold text-[10px] uppercase tracking-wider">
                            <tr>
                                <th className="px-4 py-3 w-12 text-center">No</th>
                                <th className="px-4 py-3 whitespace-nowrap">Waktu (WITA)</th>
                                <th className="px-4 py-3 whitespace-nowrap">Repository</th>
                                <th className="px-4 py-3 whitespace-nowrap">Commit</th>
                                <th className="px-4 py-3">Pesan Commit</th>
                                <th className="px-4 py-3 whitespace-nowrap">Author</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                                        <span className="loading loading-spinner loading-md text-bpom-blue"></span>
                                        <p className="mt-2 text-xs">Mengambil data commit dari GitHub...</p>
                                    </td>
                                </tr>
                            ) : pagedCommits.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                                        Tidak ada commit ditemukan untuk filter yang dipilih.
                                    </td>
                                </tr>
                            ) : (
                                pagedCommits.map((c, idx) => {
                                    const repoMeta = data?.repos?.find((r) => r.name === c.repo);
                                    const rowNumber = (page - 1) * PAGE_SIZE + idx + 1;
                                    const extraLines = c.message.includes("\n")
                                        ? c.message.split(/\r?\n/).slice(1).join(" ").trim()
                                        : "";
                                    return (
                                        <tr key={`${c.repo}-${c.sha}`} className="hover:bg-slate-50/70 transition-colors align-top">
                                            <td className="px-4 py-3 text-center text-slate-400 font-medium">{rowNumber}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-slate-600 font-medium">
                                                {formatDateTimeWita(c.date)}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedRepo(c.repo)}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-700 font-semibold text-[11px] border border-slate-200/80 transition-colors cursor-pointer"
                                                >
                                                    {repoMeta?.private && <Lock className="w-2.5 h-2.5 text-slate-400" />}
                                                    <span>{c.repo}</span>
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <a
                                                    href={c.html_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                                                    title="Buka commit di GitHub"
                                                >
                                                    <span>{c.short_sha}</span>
                                                    <ExternalLink className="w-2.5 h-2.5" />
                                                </a>
                                            </td>
                                            <td className="px-4 py-3 max-w-[440px]">
                                                <div className="font-semibold text-slate-800 break-words">{c.title}</div>
                                                {extraLines && (
                                                    <div className="text-[11px] text-slate-400 truncate mt-0.5" title={extraLines}>
                                                        {extraLines}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <div className="flex items-center gap-2">
                                                    {c.author_avatar ? (
                                                        <img
                                                            src={c.author_avatar}
                                                            alt={c.author_name}
                                                            className="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold flex items-center justify-center shrink-0">
                                                            {c.author_name.slice(0, 1).toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div className="leading-tight">
                                                        <div className="font-semibold text-slate-800">{c.author_name}</div>
                                                        {c.author_login && (
                                                            <div className="text-[10px] text-slate-400">@{c.author_login}</div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {commits.length > PAGE_SIZE && (
                    <div className="px-5 py-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                            Menampilkan {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, commits.length)} dari{" "}
                            <strong className="text-slate-800">{commits.length}</strong> commit
                        </span>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page <= 1}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                            >
                                Sebelumnya
                            </button>
                            <span className="px-2 font-semibold text-slate-700">
                                {page} / {totalPages}
                            </span>
                            <button
                                type="button"
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page >= totalPages}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                            >
                                Berikutnya
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

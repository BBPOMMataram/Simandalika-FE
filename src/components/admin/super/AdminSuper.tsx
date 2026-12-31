import { useState, useEffect } from "react"
import CountUp from "react-countup"
import Link from "next/link"
import {
    AppWindow,
    Briefcase,
    GraduationCap,
    ShieldCheck,
    UserCheck,
    Users,
    UserX,
} from "lucide-react"
import {
    ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, PieChart, Pie, Cell, Legend,
} from "recharts"
import api from "@/utils/api"
import { User } from "@/types/auth"
import DashboardSuper from "./dashboard/DashboardSuper"

const AUTH_URL = process.env.NEXT_PUBLIC_BACKEND_URL_AUTH

const PIE_COLORS = ["#3b82f6", "#f59e0b"]
const BAR_COLORS = ["#2563eb", "#7c3aed", "#0d9488", "#db2777", "#ea580c", "#65a30d", "#0891b2", "#9333ea"]

export default function AdminSuper({ user }: { user: User }) {
    const [dataDashboard, setDataDashboard] = useState<any>(null)
    const [stats, setStats] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.get(`${AUTH_URL}/api/super/stats`)
                setStats(res.data)
            } catch (e) {
                console.error("Gagal memuat statistik:", e)
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [])

    const cards = [
        {
            label: "Total Users",
            value: stats?.total_users,
            href: "/admin/super/users",
            icon: Users,
            bar: "from-[#004281] to-sky-400",
            iconWrap: "bg-blue-50 dark:bg-sky-500/15 text-[#005baa] dark:text-sky-300 border-blue-100 dark:border-sky-500/30",
            num: "text-[#004281] dark:text-sky-300",
            hover: "hover:border-sky-300 dark:hover:border-sky-400/50",
        },
        {
            label: "Aplikasi (Sites)",
            value: stats?.total_sites,
            href: "/admin/super/sites",
            icon: AppWindow,
            bar: "from-violet-600 to-fuchsia-400",
            iconWrap: "bg-purple-50 dark:bg-purple-500/15 text-violet-700 dark:text-violet-300 border-purple-100 dark:border-purple-500/30",
            num: "text-violet-700 dark:text-violet-300",
            hover: "hover:border-violet-300 dark:hover:border-violet-400/50",
        },
        {
            label: "Pegawai",
            value: stats?.total_pegawai,
            href: "/admin/super/users",
            icon: Briefcase,
            bar: "from-emerald-600 to-teal-400",
            iconWrap: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-500/30",
            num: "text-emerald-700 dark:text-emerald-300",
            hover: "hover:border-emerald-300 dark:hover:border-emerald-400/50",
        },
        {
            label: "Mahasiswa",
            value: stats?.total_mahasiswa,
            href: "/admin/super/users",
            icon: GraduationCap,
            bar: "from-sky-500 to-cyan-400",
            iconWrap: "bg-sky-50 dark:bg-cyan-500/15 text-sky-700 dark:text-cyan-300 border-sky-100 dark:border-cyan-500/30",
            num: "text-sky-700 dark:text-cyan-300",
            hover: "hover:border-cyan-300 dark:hover:border-cyan-400/50",
        },
        {
            label: "Admin",
            value: stats?.total_admin,
            href: "/admin/super/users",
            icon: ShieldCheck,
            bar: "from-amber-500 to-orange-400",
            iconWrap: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-100 dark:border-amber-500/30",
            num: "text-amber-700 dark:text-amber-300",
            hover: "hover:border-amber-300 dark:hover:border-amber-400/50",
        },
        {
            label: "User Aktif",
            value: stats?.total_active,
            href: "/admin/super/users",
            icon: UserCheck,
            bar: "from-[#04a451] to-emerald-400",
            iconWrap: "bg-emerald-50 dark:bg-emerald-500/15 text-[#04a451] dark:text-emerald-300 border-emerald-100 dark:border-emerald-500/30",
            num: "text-[#04a451] dark:text-emerald-300",
            hover: "hover:border-emerald-300 dark:hover:border-emerald-400/50",
        },
        {
            label: "User Nonaktif",
            value: stats?.total_inactive,
            href: "/admin/super/users",
            icon: UserX,
            bar: "from-rose-600 to-pink-400",
            iconWrap: "bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-100 dark:border-rose-500/30",
            num: "text-rose-600 dark:text-rose-300",
            hover: "hover:border-rose-300 dark:hover:border-rose-400/50",
        },
    ]

    // Ditampilkan di bawah semua kartu (lihat DashboardSuper)
    const charts = !loading && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Grafik 1: Trend registrasi 6 bulan */}
            <div className="bg-white rounded-2xl shadow px-6 py-5">
                <h3 className="font-semibold text-gray-800 mb-4">Registrasi User — 6 Bulan Terakhir</h3>
                <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={stats.trend_registrasi || []}>
                        <defs>
                            <linearGradient id="gradReg" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="bulan" fontSize={12} tickLine={false} />
                        <YAxis allowDecimals={false} fontSize={12} tickLine={false} />
                        <Tooltip />
                        <Area type="monotone" dataKey="total" name="User Baru"
                            stroke="#3b82f6" strokeWidth={2} fill="url(#gradReg)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* Grafik 2: Distribusi tipe user (pie) */}
            <div className="bg-white rounded-2xl shadow px-6 py-5">
                <h3 className="font-semibold text-gray-800 mb-4">Komposisi Tipe User</h3>
                <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                        <Pie
                            data={stats.distribusi_tipe || []}
                            dataKey="total"
                            nameKey="nama"
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={85}
                            paddingAngle={3}
                            label={({ name, value }: any) => `${name}: ${value}`}
                            labelLine={false}
                        >
                            {(stats.distribusi_tipe || []).map((_: any, i: number) => (
                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip />
                        <Legend verticalAlign="bottom" height={28} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    )

    return (
        <>
            <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/80 dark:border-[#29384d] shadow-xs px-6 sm:px-8 py-4 flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-slate-100 uppercase tracking-tight">Admin Panel Administrator</h2>
            </div>

            <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/80 dark:border-[#29384d] shadow-xs px-5 sm:px-6 py-5 mt-3">
                {loading ? (
                    <div className="flex justify-center py-10">
                        <span className="loading loading-spinner loading-lg text-primary"></span>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                        {cards.map((c) => {
                            const IconComp = c.icon
                            return (
                                <Link
                                    key={c.label}
                                    href={c.href}
                                    onMouseMove={(e) => {
                                        const rect = e.currentTarget.getBoundingClientRect()
                                        e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`)
                                        e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`)
                                    }}
                                    className={`bpom-card-spotlight group relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-[#29384d] bg-slate-50/70 dark:bg-[#1a2636] p-4 sm:p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${c.hover}`}
                                >
                                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${c.bar}`} />
                                    <div className="relative z-10 flex items-start justify-between gap-2">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            {c.label}
                                        </p>
                                        <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-110 ${c.iconWrap}`}>
                                            <IconComp className="h-4 w-4" />
                                        </span>
                                    </div>
                                    <p className={`relative z-10 text-3xl lg:text-4xl font-extrabold mt-3 tracking-tight ${c.num}`}>
                                        <CountUp end={c.value || 0} duration={1.2} separator="." />
                                    </p>
                                </Link>
                            )
                        })}
                    </div>
                )}
            </div>

            {/* Isi dashboard user, dengan komponen terpisah khusus superadmin */}
            <div className="mt-6">
                <DashboardSuper user={user} charts={charts} />
            </div>

            {/* Dashboard lama (Siap Melayani) — disembunyikan sementara
            <div className="bg-white rounded-2xl shadow px-8 py-4 mt-2"> ... </div> */}
        </>
    )
}
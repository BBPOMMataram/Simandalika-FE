"use client"
import FooterUserArea from "@/components/main/user-area/Footer";
import HeaderUserArea from "@/components/main/user-area/Header";
import { getUser } from "@/features/authSlice";
import { AppDispatch, RootState } from "@/redux/store";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import AdminSuper from "../super/AdminSuper";
import AdminNotifikasiSuper from "../super/notifikasi/AdminNotifikasiSuper";
import UserProfile from "@/components/main/user-area/profile/Profile";
import UserSettings from "@/components/main/user-area/settings/Settings";
import AdminUserAdminSuper from "../super/users/AdminUserAdminSuper";
import AdminSitesSuper from "../super/sites/AdminSitesSuper";
import AdminErrorReportsSuper from "../super/error-reports/AdminErrorReportsSuper";
import AdminAuthLogsSuper from "../super/auth-logs/AdminAuthLogsSuper";
import AdminActivitySuper from "../super/activity/AdminActivitySuper";
import AdminForumSuper from "../super/forum/AdminForumSuper";
import AdminDevReportSuper from "../super/report/AdminDevReportSuper";
import SidebarAdminSuper from "./sidebar/SidebarAdminSuper";

export default function AdminAreaAdminSuper() {
    const [callName, setCallName] = useState<string>("");
    const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

    const { user } = useSelector((state: RootState) => state.auth);
    const dispatch = useDispatch<AppDispatch>()
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        dispatch(getUser())
    }, [dispatch])

    useEffect(() => {
        try {
            const saved = localStorage.getItem("bpom_superadmin_sidebar_collapsed");
            if (saved !== null) {
                setSidebarCollapsed(saved === "1");
            } else if (typeof window !== "undefined" && window.innerWidth < 1024) {
                setSidebarCollapsed(true);
            }
        } catch {
            // ignore storage errors
        }
    }, []);

    const handleToggleSidebar = () => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                localStorage.setItem("bpom_superadmin_sidebar_collapsed", next ? "1" : "0");
            } catch {
                // ignore
            }
            return next;
        });
    };

    // CALL NAME DIPISAH KARENA SAAT USER KETIK DI KOLOM INPUT CALL NAME MAKA DI HEADER NYA JUGA IKUT TERUBAH
    useEffect(() => {
        if (user) {
            setCallName(user.call_name || "");
            const isSuperadmin = user.role?.level === 'superadmin'
            // admin jika role level admin DAN memiliki salah satu site dengan id = 12 (site best employee)
            const isAdminThisSite = Array.isArray(user.sites) && user.sites.some((s: any) => Number(s?.id) === 12)
            const isAdmin = user.role?.level === 'admin' && isAdminThisSite
            if (!isAdmin && !isSuperadmin) {
                router.replace('/unauthorized');
                return;
            }
            // CRUD Data Aplikasi (sites), Laporan Eror, Log Auth, Kunjungan, Forum, & Dev Report khusus superadmin
            if (
                (pathname === '/admin/super/sites' ||
                    pathname === '/admin/super/error-reports' ||
                    pathname === '/admin/super/auth-logs' ||
                    pathname === '/admin/super/activity' ||
                    pathname === '/admin/super/forum' ||
                    pathname === '/admin/super/report') &&
                !isSuperadmin
            ) {
                router.replace('/unauthorized');
            }
        }
    }, [user, router, pathname]);

    return (
        <main className="bpom-app-shell flex h-screen bg-gray-100 dark:bg-[#0f1722] text-slate-900 dark:text-[#e8eff7] w-full overflow-x-hidden transition-colors">
            <SidebarAdminSuper collapsed={sidebarCollapsed} />
            <div className="flex-1 min-w-0 flex flex-col">
                <HeaderUserArea
                    user={user}
                    callName={callName}
                    sidebarCollapsed={sidebarCollapsed}
                    onToggleSidebar={handleToggleSidebar}
                    toggleButtonClassName="inline-flex"
                />
                <div className="flex-1 p-8 overflow-y-auto">
                    <div key={pathname} className="bpom-page-enter">
                    {/* ADMIN DASHBOARD PANEL */}
                    {
                        pathname === '/admin/super' && user &&
                        <AdminSuper user={user} />
                    }
                    {/* OTHERS */}
                    {
                        pathname === '/admin/super/users' && user &&
                        <AdminUserAdminSuper />
                    }
                    {
                        pathname === '/admin/super/sites' && user?.role?.level === 'superadmin' &&
                        <AdminSitesSuper />
                    }
                    {
                        pathname === '/admin/super/error-reports' && user?.role?.level === 'superadmin' &&
                        <AdminErrorReportsSuper />
                    }
                    {
                        pathname === '/admin/super/auth-logs' && user?.role?.level === 'superadmin' &&
                        <AdminAuthLogsSuper />
                    }
                    {
                        pathname === '/admin/super/activity' && user?.role?.level === 'superadmin' &&
                        <AdminActivitySuper />
                    }
                    {
                        pathname === '/admin/super/forum' && user?.role?.level === 'superadmin' &&
                        <AdminForumSuper />
                    }
                    {
                        pathname === '/admin/super/report' && user?.role?.level === 'superadmin' &&
                        <AdminDevReportSuper />
                    }
                    {
                        pathname === '/admin/super/notifikasi' && user &&
                        <AdminNotifikasiSuper />
                    }
                    {
                        pathname === '/admin/super/profile' && user &&
                        <UserProfile user={user} updateCallName={setCallName} callName={callName} />
                    }
                    {
                        pathname === '/admin/super/settings' && user &&
                        <UserSettings user={user} />
                    }
                    </div>
                    <FooterUserArea />
                </div>
            </div>
        </main>
    );
}

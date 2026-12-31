"use client"
import { getUser } from "@/features/authSlice";
import { AppDispatch, RootState } from "@/redux/store";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import FooterUserArea from "./Footer";
import HeaderUserArea from "./Header";
import NotificationDetail from "./notification/NotificationDetail";
import NotificationList from "./notification/NotificationList";
import OurApps from "./our-apps/OurApps";
import Dashboard from "./dashboard/Dashboard";
import ForumFeed from "./forum/ForumFeed";
import Profile from "./profile/Profile";
import ReportErrorPage from "./report-error/ReportErrorPage";
import Settings from "./settings/Settings";
import Sidebar from "./Sidebar";

export default function UserArea() {
    const [callName, setCallName] = useState<string>("");
    const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

    const { user } = useSelector((state: RootState) => state.auth);
    const dispatch = useDispatch<AppDispatch>()
    const pathname = usePathname();

    useEffect(() => {
        dispatch(getUser())
    }, [dispatch])

    useEffect(() => {
        try {
            const saved = localStorage.getItem("bpom_user_sidebar_collapsed");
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
                localStorage.setItem("bpom_user_sidebar_collapsed", next ? "1" : "0");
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
        }
    }, [user]);

    return (
        <main className="bpom-app-shell flex min-h-dvh md:h-screen w-full overflow-x-hidden bg-gray-100 dark:bg-[#0f1722] text-slate-900 dark:text-[#e8eff7] select-none transition-colors">
            <Sidebar collapsed={sidebarCollapsed} />
            <div className="flex-1 min-w-0 flex flex-col">
                <HeaderUserArea
                    user={user}
                    callName={callName}
                    sidebarCollapsed={sidebarCollapsed}
                    onToggleSidebar={handleToggleSidebar}
                />
                <div className="flex-1 min-w-0 px-3.5 py-4 pb-24 sm:px-6 sm:py-6 md:p-8 md:pb-8 overflow-y-auto overflow-x-hidden">
                    <div key={pathname} className="bpom-page-enter">
                    {
                        pathname === '/profile' && user &&
                        <Profile user={user} updateCallName={setCallName} callName={callName} />
                    }
                    {
                        pathname === '/settings' && user &&
                        <Settings user={user} />
                    }
                    {
                        pathname === '/dashboard' && user &&
                        <Dashboard user={user} />
                    }
                    {
                        pathname === '/our-apps' && user &&
                        <OurApps user={user} />
                    }
                    {
                        pathname === '/notification' && user &&
                        <NotificationList user={user} />
                    }
                    {
                        pathname.startsWith('/notification/') && user &&
                        <NotificationDetail user={user} />
                    }
                    {
                        pathname === '/forum' && user &&
                        <ForumFeed user={user} />
                    }
                    {
                        (pathname === '/error-reports' || pathname === '/report-error') && user &&
                        <ReportErrorPage user={user} />
                    }
                    </div>
                    <FooterUserArea />
                </div>
            </div>
        </main>
    );
}

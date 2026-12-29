"use client";

import UserProfileDropdown from "@/components/common/UserProfileDropdown";
import NotificationBell from "@/components/simandalika/hero/NotificationBell";
import { RootState } from "@/redux/store";
import { useSelector } from "react-redux";

interface NavbarProps {
    isSidebarOpen: boolean;
    setIsSidebarOpen: (val: boolean) => void;
}

export default function NavbarESapa({ isSidebarOpen, setIsSidebarOpen }: NavbarProps) {
    const { user } = useSelector((state: RootState) => state.auth);

    return (
        <div className="h-14 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)] z-40 px-4 sm:px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
            <div className="flex items-center">
                <button
                    type="button"
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                    aria-label="Toggle Sidebar"
                >
                    <span className="material-symbols-outlined text-[20px]">
                        {isSidebarOpen ? "menu_open" : "menu"}
                    </span>
                </button>
            </div>

            <div className="flex items-center gap-3">
                <NotificationBell />
                <UserProfileDropdown user={user} size={34} />
            </div>
        </div>
    );
}

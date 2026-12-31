"use client";
import Image from "next/image";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import ButtonLogin from "./ButtonLogin";
import DynamicText from "./DynamicText";
import SimandalikaText from "./SimandalikaText";
import PaulaHeroCalendar from "./PaulaHeroCalendar";
import NotificationBell from "./NotificationBell";
import UserProfileDropdown from "@/components/common/UserProfileDropdown";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useSelector } from "react-redux";
import { RootState } from "@/redux/store";

const Hero = () => {
    const user = useSelector((state: RootState) => state.auth.user);
    const { isDark, toggleDarkMode } = useDarkMode();

    return (
        <div className="pt-4 sm:pt-6 lg:pt-8 pb-6 flex flex-col items-center px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
            {/* Top Navigation Bar: Dark Mode Toggle, Central Notification Bell & User Profile */}
            <div className="w-full flex items-center justify-end gap-3 mb-2">
                <button
                    type="button"
                    onClick={toggleDarkMode}
                    aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
                    title={isDark ? "Mode Terang" : "Mode Gelap"}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/90 dark:border-[#2e4057] bg-white/95 dark:bg-[#16202e]/95 shadow-xs hover:bg-slate-50 dark:hover:bg-[#1f2e42] hover:border-blue-300 dark:hover:border-emerald-500/40 transition cursor-pointer"
                >
                    {isDark ? (
                        <Sun className="h-[19px] w-[19px] text-amber-300" />
                    ) : (
                        <Moon className="h-[19px] w-[19px] text-[#004281]" />
                    )}
                </button>
                <NotificationBell />
                <UserProfileDropdown user={user} size={36} />
            </div>

            <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                {/* Left Column: Hero Brand & Info */}
                <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left space-y-3 sm:space-y-3.5">
                    <Link href="/" className="logo inline-block" title="Halaman Utama SIMANDALIKA">
                        <Image
                            src="/assets/images/bpom_without_label.webp"
                            alt="Logo BBPOM di Mataram"
                            width={90}
                            height={90}
                            priority
                            className="object-cover drop-shadow-sm dark:drop-shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                        />
                    </Link>
                    <div className="hidden sm:block">
                        <DynamicText />
                    </div>
                    <div className="space-y-1">
                        <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                            Selamat Datang{user && <> <span className="text-[rgb(0,201,81)] dark:text-emerald-400">{user.call_name || user.name}</span></>} di
                        </h2>
                        <div className="flex justify-center lg:justify-start">
                            <SimandalikaText />
                        </div>
                    </div>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed">
                        Sistem Monitoring Digitalisasi Aplikasi Terpadu Balai Besar POM di Mataram
                    </p>
                    <div className="pt-1.5 flex items-center gap-3">
                        <Link href="/login" aria-label="Login to Si Mandalika">
                            <ButtonLogin />
                        </Link>
                    </div>
                </div>

                {/* Right Column: Combined Calendar */}
                <div className="lg:col-span-5 flex justify-center lg:justify-end w-full">
                    <PaulaHeroCalendar />
                </div>
            </div>

            {/* Scroll Down Arrow */}
            <div className="arrow-icon mt-6 animate-bounce">
                <a href="#main" aria-label="Scroll to services">
                    <span className="material-symbols-outlined text-slate-400 hover:text-blue-600 dark:hover:text-emerald-400 transition-colors text-2xl">
                        arrow_cool_down
                    </span>
                </a>
            </div>
        </div>
    );
};

export default Hero;

import dayjs from "dayjs";

export default function FooterUserArea() {
    return (
        <div className="bg-white dark:bg-[#16202e] rounded-2xl border border-slate-200/80 dark:border-[#29384d] shadow-xs px-4 sm:px-8 py-3.5 mt-6 text-center sm:text-left transition-colors">
            <p className="text-[11px] sm:text-xs text-gray-400 dark:text-slate-400">
                Copyright &copy; BBPOM di Mataram {dayjs().format("YYYY")} All rights reserved
            </p>
        </div>
    )
}
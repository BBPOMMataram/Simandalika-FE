import { showAlert } from "@/features/alertSlice"
import { logout } from "@/features/authSlice"
import { useRouter } from "next/navigation"
import { AppDispatch } from "@/redux/store"
import { useDispatch } from "react-redux"

export default function LogoutBtn() {
    const dispatch = useDispatch<AppDispatch>()
    const router = useRouter()

    const handleClick = () => {
        dispatch(logout())
        dispatch(showAlert({ type: 'success', message: 'You have been logged out', description: 'logout success' }))
        router.push('/login')
    }

    return (
        <button
            type="button"
            className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition cursor-pointer"
            onClick={handleClick}
        >
            <span className="material-symbols-outlined text-[18px]">
                chip_extraction
            </span>
            <span>Logout</span>
        </button>
    )
}
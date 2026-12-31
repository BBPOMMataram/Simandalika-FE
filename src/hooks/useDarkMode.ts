"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "bpom_theme";
const THEME_EVENT = "bpom:theme-change";

export function useDarkMode() {
    const [isDark, setIsDark] = useState<boolean>(false);

    useEffect(() => {
        const readCurrent = () => {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved === "dark") return true;
                if (saved === "light") return false;
            } catch {
                // ignore storage errors
            }
            return document.documentElement.classList.contains("dark");
        };

        const initial = readCurrent();
        setIsDark(initial);
        document.documentElement.classList.toggle("dark", initial);

        const handleSync = (e: Event) => {
            const detail = (e as CustomEvent<boolean>).detail;
            if (typeof detail === "boolean") {
                setIsDark(detail);
            } else {
                setIsDark(document.documentElement.classList.contains("dark"));
            }
        };

        const handleStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) {
                const next = e.newValue === "dark";
                document.documentElement.classList.toggle("dark", next);
                setIsDark(next);
            }
        };

        window.addEventListener(THEME_EVENT, handleSync);
        window.addEventListener("storage", handleStorage);
        return () => {
            window.removeEventListener(THEME_EVENT, handleSync);
            window.removeEventListener("storage", handleStorage);
        };
    }, []);

    const setDarkMode = useCallback((next: boolean) => {
        document.documentElement.classList.toggle("dark", next);
        try {
            localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
        } catch {
            // ignore
        }
        setIsDark(next);
        window.dispatchEvent(new CustomEvent<boolean>(THEME_EVENT, { detail: next }));
    }, []);

    const toggleDarkMode = useCallback(() => {
        setDarkMode(!document.documentElement.classList.contains("dark"));
    }, [setDarkMode]);

    return { isDark, setDarkMode, toggleDarkMode };
}

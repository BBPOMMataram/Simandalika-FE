"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "./ConfirmDialog";

/**
 * Peringatan "Perubahan belum disimpan" untuk form yang sudah diubah (dirty = true).
 * - Menutup/memuat ulang tab: peringatan bawaan browser.
 * - Klik tautan di dalam aplikasi (mis. menu sidebar): pop-up konfirmasi SIMANRIS.
 * - Tombol tutup/batal pada form: panggil `confirmLeave()` lebih dulu.
 * Tombol "kembali" browser tidak bisa dicegat dengan aman oleh Next.js, jadi tidak ditangani di sini.
 */
export function useUnsavedChanges(dirty: boolean): { confirmLeave: () => Promise<boolean> } {
  const confirm = useConfirm();
  const router = useRouter();

  const confirmLeave = useCallback(async () => {
    if (!dirty) return true;
    return confirm({
      action: "danger",
      title: "Perubahan belum disimpan. Tetap keluar?",
      message: "Isian yang belum disimpan akan hilang.",
      confirmLabel: "Ya, keluar",
      cancelLabel: "Lanjut mengisi",
    });
  }, [confirm, dirty]);

  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const onLinkClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmLeave().then((ok) => {
        if (ok) router.push(`${url.pathname}${url.search}${url.hash}`);
      });
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onLinkClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onLinkClick, true);
    };
  }, [dirty, confirmLeave, router]);

  return { confirmLeave };
}

"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import type { ManagedUserRole } from "../types";
import { MANAGED_USER_ROLE_LABELS } from "../types";
import { useToast } from "../shared/Toast";

export type Notice = { type: "success" | "error"; text: string } | null;

/** Pesan berhasil tampil sebagai toast; pesan gagal tetap di halaman sampai ditutup. */
export function NoticeBar({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const toast = useToast();

  useEffect(() => {
    if (notice?.type !== "success") return;
    toast.success(notice.text);
    onClose();
  }, [notice, onClose, toast]);

  if (!notice || notice.type === "success") return null;
  return (
    <div
      className="flex items-start justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
      role="alert"
    >
      <span>{notice.text}</span>
      <button type="button" onClick={onClose} aria-label="Tutup pesan" className="shrink-0 opacity-70 hover:opacity-100">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

const ROLE_STYLES: Record<ManagedUserRole, string> = {
  pic_balai: "bg-[#005baa] text-white",
  pic_fungsi: "bg-[#eef5fc] text-[#004281]",
  katim: "bg-slate-100 text-slate-700",
};

export function RoleBadge({ role }: { role: ManagedUserRole }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_STYLES[role]}`}>
      {MANAGED_USER_ROLE_LABELS[role]}
    </span>
  );
}

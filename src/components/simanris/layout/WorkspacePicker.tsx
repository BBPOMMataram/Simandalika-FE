"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, ClipboardCheck, Eye, Loader2, User, Users } from "lucide-react";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import type { SimanrisWorkspace } from "../types";

export const WORKSPACE_PATH = "/simanris/ruang-kerja";

/** Tautan yang langsung masuk ke satu ruang kerja, lalu membuka Dashboard. */
export const workspaceHref = (workspace: SimanrisWorkspace) => `${WORKSPACE_PATH}?pilih=${workspace}`;

export const WORKSPACE_LABELS: Record<SimanrisWorkspace, string> = {
  pic_balai: "PIC Balai",
  pimpinan: "Pimpinan",
  katim: "Katim",
  pic_fungsi: "PIC Fungsi",
  pegawai: "Pegawai",
};

export const WORKSPACE_INFO: Record<SimanrisWorkspace, { icon: typeof User; badge: string; desc: string }> = {
  pic_balai: { icon: Building2, badge: "Semua fungsi", desc: "Kelola pengguna, data Excel, dan jadwal pengisian untuk semua fungsi." },
  pimpinan: { icon: Eye, badge: "Hanya lihat", desc: "Lihat usulan risiko, Usulan Manris, dan pengujian semua fungsi." },
  katim: { icon: Users, badge: "Persetujuan", desc: "Setujui usulan risiko dan isi Usulan Manris fungsi Anda." },
  pic_fungsi: { icon: ClipboardCheck, badge: "Per fungsi", desc: "Proses usulan risiko dan isi hasil pengujian fungsi Anda." },
  pegawai: { icon: User, badge: "Pegawai", desc: "Isi survei dan ajukan usulan risiko." },
};

/**
 * Halaman antara saat memilih aktor dari dropdown (?pilih=...): ganti peran, lalu buka Dashboard.
 * Tanpa pilihan yang sah, langsung ke Dashboard dengan aktor yang sedang dipakai.
 */
export function WorkspaceSwitch() {
  const { me, selectWorkspace } = useSimanrisActor();
  const router = useRouter();
  const requested = useSearchParams().get("pilih");
  const target = (me?.workspaces ?? []).find((w) => w === requested);
  const done = !target || me?.active_workspace === target;

  useEffect(() => {
    // Setelah izin peran baru termuat, komponen ini tampil lagi dan baru pindah ke Dashboard.
    if (done) router.replace("/simanris/dashboard");
    else void selectWorkspace(target);
  }, [done, target, router, selectWorkspace]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-500" role="status">
      <Loader2 className="h-6 w-6 animate-spin text-[#005baa]" />
      <p className="text-sm">Membuka Dashboard{target ? ` ${WORKSPACE_LABELS[target]}` : ""}...</p>
    </div>
  );
}

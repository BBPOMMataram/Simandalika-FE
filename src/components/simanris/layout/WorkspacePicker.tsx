"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Building2, ClipboardCheck, Eye, User, Users } from "lucide-react";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import type { SimanrisWorkspace } from "../types";

export const WORKSPACE_PATH = "/simanris/ruang-kerja";

export const WORKSPACE_LABELS: Record<SimanrisWorkspace, string> = {
  pic_balai: "PIC Balai",
  pimpinan: "Pimpinan",
  katim: "Katim",
  pic_fungsi: "PIC Fungsi",
  pegawai: "Pegawai",
};

const WORKSPACE_INFO: Record<SimanrisWorkspace, { icon: typeof User; desc: string }> = {
  pic_balai: { icon: Building2, desc: "Kelola pengguna, data Excel, dan jadwal pengisian untuk semua fungsi." },
  pimpinan: { icon: Eye, desc: "Lihat usulan risiko, rekap Manris, dan pengujian semua fungsi." },
  katim: { icon: Users, desc: "Setujui usulan risiko dan lihat rekap Manris fungsi Anda." },
  pic_fungsi: { icon: ClipboardCheck, desc: "Proses usulan risiko dan isi hasil pengujian fungsi Anda." },
  pegawai: { icon: User, desc: "Isi survei dan ajukan usulan risiko." },
};

/** Pilihan ruang kerja untuk akun berperan ganda. Izin tetap diputuskan backend. */
export function WorkspacePicker() {
  const { me, selectWorkspace } = useSimanrisActor();
  const router = useRouter();
  const pathname = usePathname();
  const [choosing, setChoosing] = useState(false);

  const choose = async (workspace: SimanrisWorkspace) => {
    setChoosing(true);
    // Pindah peran selalu mulai dari Dashboard; pilihan pertama tetap di halaman yang dituju.
    const switching = Boolean(me?.active_workspace) || pathname === WORKSPACE_PATH;
    const next = await selectWorkspace(workspace);
    if (next && switching) router.push("/simanris/dashboard");
  };

  return (
    <div className="mx-auto mt-6 grid max-w-3xl gap-4 sm:grid-cols-2">
      {(me?.workspaces ?? []).map((workspace) => {
        const { icon: Icon, desc } = WORKSPACE_INFO[workspace];
        const active = me?.active_workspace === workspace;
        return (
          <button
            key={workspace}
            type="button"
            disabled={choosing}
            onClick={() => void choose(workspace)}
            className="group flex items-start gap-4 rounded-2xl bg-white p-5 text-left shadow-[0_2px_10px_rgba(15,23,42,0.05)] outline-none transition-colors hover:bg-[#eef5fc] focus-visible:ring-2 focus-visible:ring-[#005baa] disabled:opacity-60"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef5fc] text-[#005baa]">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-base font-bold text-slate-800">
                {WORKSPACE_LABELS[workspace]}
                {active && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Sedang dipakai</span>}
              </span>
              <span className="mt-1 block text-sm text-slate-600">{desc}</span>
            </span>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#005baa]" />
          </button>
        );
      })}
    </div>
  );
}

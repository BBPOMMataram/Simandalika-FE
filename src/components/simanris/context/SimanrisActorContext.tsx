"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { SimanrisAbility, SimanrisMe, SimanrisWorkspace } from "../types";
import { extractApiErrorMessage, setSimanrisWorkspace, simanrisApi } from "../lib/simanrisApi";

/**
 * Status sesi SIMANRIS:
 * - loading: /me sedang dimuat
 * - ready: profil & izin tersedia
 * - unauthenticated: backend menolak (401) → harus login ulang
 * - forbidden: akun valid tetapi tidak boleh memakai SIMANRIS (mis. bukan pegawai)
 * - error: gangguan koneksi / server
 */
export type SimanrisSessionStatus =
  | "loading"
  | "ready"
  | "unauthenticated"
  | "forbidden"
  | "error";

interface SimanrisActorContextValue {
  me: SimanrisMe | null;
  status: SimanrisSessionStatus;
  errorMessage: string | null;
  /**
   * Cek izin untuk menampilkan menu/tombol. Untuk izin berlingkup fungsi
   * (risk.draft, testing.edit, ...) sertakan functionId. Keputusan final tetap di backend.
   */
  can: (ability: SimanrisAbility, functionId?: number | null) => boolean;
  refresh: () => Promise<void>;
  /** true bila akun punya lebih dari satu ruang kerja. */
  canSwitchWorkspace: boolean;
  /** true bila ruang kerja harus dipilih dulu sebelum menu ditampilkan. */
  needsWorkspace: boolean;
  /** Pindah ruang kerja, lalu muat ulang izin. Mengembalikan profil baru (null bila gagal). */
  selectWorkspace: (workspace: SimanrisWorkspace) => Promise<SimanrisMe | null>;
}

/** Pilihan terakhir di browser ini. Hanya kemudahan; backend selalu memeriksa ulang perannya. */
const WORKSPACE_KEY = "simanris:ruang-kerja";

function readWorkspace(): SimanrisWorkspace | null {
  try {
    return window.localStorage.getItem(WORKSPACE_KEY) as SimanrisWorkspace | null;
  } catch {
    return null;
  }
}

function storeWorkspace(workspace: SimanrisWorkspace | null) {
  try {
    if (workspace) window.localStorage.setItem(WORKSPACE_KEY, workspace);
    else window.localStorage.removeItem(WORKSPACE_KEY);
  } catch {
    // Penyimpanan browser diblokir: pilihan berlaku sampai halaman dimuat ulang.
  }
}

const SimanrisActorContext = createContext<SimanrisActorContextValue | null>(null);

function statusFromError(err: unknown): SimanrisSessionStatus {
  const code = (err as { response?: { status?: number } })?.response?.status;
  if (code === 401) return "unauthenticated";
  if (code === 403) return "forbidden";
  return "error";
}

export function SimanrisActorProvider({
  children,
  enabled = true,
}: {
  children: React.ReactNode;
  /**
   * false = jangan panggil /me dulu (mis. sesi portal Auth-BPOM masih dimuat).
   * Mencegah status "unauthenticated" palsu yang memicu redirect ke login.
   */
  enabled?: boolean;
}) {
  const [me, setMe] = useState<SimanrisMe | null>(null);
  const [status, setStatus] = useState<SimanrisSessionStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMe = useCallback(async (workspace: SimanrisWorkspace | null): Promise<SimanrisMe | null> => {
    setStatus("loading");
    setErrorMessage(null);
    setSimanrisWorkspace(workspace);
    try {
      const data = await simanrisApi.getMe();
      // Akun berperan tunggal, atau pilihan lama yang perannya sudah dilepas: jangan dikirim lagi.
      if ((data.workspaces?.length ?? 0) < 2 || !data.active_workspace) {
        setSimanrisWorkspace(null);
        if (workspace) storeWorkspace(null);
      }
      setMe(data);
      setStatus(data.is_authenticated ? "ready" : "unauthenticated");
      return data;
    } catch (err) {
      setMe(null);
      setStatus(statusFromError(err));
      setErrorMessage(extractApiErrorMessage(err, "Gagal memuat profil SIMANRIS."));
      return null;
    }
  }, []);

  const refresh = useCallback(async () => {
    await loadMe(readWorkspace());
  }, [loadMe]);

  const selectWorkspace = useCallback(
    (workspace: SimanrisWorkspace) => {
      storeWorkspace(workspace);
      return loadMe(workspace);
    },
    [loadMe],
  );

  const canSwitchWorkspace = (me?.workspaces?.length ?? 0) > 1;
  const needsWorkspace = canSwitchWorkspace && !me?.active_workspace;

  useEffect(() => {
    if (!enabled) {
      setStatus("loading");
      return;
    }
    void refresh();
  }, [enabled, refresh]);

  const can = useCallback(
    (ability: SimanrisAbility, functionId?: number | null) => {
      if (!me || !me.permissions.includes(ability)) return false;
      const scope = me.function_scopes?.[ability];
      if (!scope) return true; // izin berlaku untuk semua fungsi
      return functionId !== undefined && functionId !== null && scope.includes(functionId);
    },
    [me],
  );

  const value = useMemo(
    () => ({ me, status, errorMessage, can, refresh, canSwitchWorkspace, needsWorkspace, selectWorkspace }),
    [me, status, errorMessage, can, refresh, canSwitchWorkspace, needsWorkspace, selectWorkspace],
  );

  return (
    <SimanrisActorContext.Provider value={value}>{children}</SimanrisActorContext.Provider>
  );
}

export function useSimanrisActor(): SimanrisActorContextValue {
  const ctx = useContext(SimanrisActorContext);
  if (!ctx) {
    throw new Error("useSimanrisActor harus dipakai di dalam <SimanrisActorProvider>.");
  }
  return ctx;
}

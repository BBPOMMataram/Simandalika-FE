"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  AlertTriangle,
  Loader2,
  LogIn,
  RefreshCw,
} from "lucide-react";
import FooterUserArea from "@/components/main/user-area/Footer";
import { getUser } from "@/features/authSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import { setSimanrisActorHeaders } from "../lib/simanrisApi";
import {
  SimanrisActorProvider,
  clearStoredWorkspace,
  useSimanrisActor,
} from "../context/SimanrisActorContext";
import { ConfirmProvider } from "../shared/ConfirmDialog";
import { ToastProvider } from "../shared/Toast";
import "./simanris-glass.css";
import SidebarSimanris, { isSimanrisPathAllowed, pimpinanDescription, resolveSimanrisPageMeta } from "./SidebarSimanris";
import { WORKSPACE_PATH, WorkspaceSwitch } from "./WorkspacePicker";
import { SimanrisHeader } from "./SimanrisHeader";
import { greetingName } from "./greetingName";
import { StatusGuideModal, statusGuideFor } from "./StatusGuide";
import { TaskProvider } from "./TaskReminder";

// Font area setelah login: Inter (kesan formal dan bersih). Font dimuat di app/layout.tsx.
const SIMANRIS_FONT_FAMILY =
  '"Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

interface SimanrisShellProps {
  children: React.ReactNode;
}

/**
 * Kerangka halaman internal /simanris/* (semua kecuali landing /simanris).
 * Wajib login: identitas & izin diambil dari GET /api/simanris/me.
 */
/**
 * Alur akses:
 * 1. Tunggu sesi portal (Auth-BPOM /api/me) selesai dimuat.
 * 2. Portal menyatakan belum login → ke /login?redirectUrl=<halaman ini>. Setelah login,
 *    LoginForm mengembalikan pengguna ke halaman SIMANRIS yang tadi dibuka.
 * 3. Sudah login → baru panggil /api/simanris/me. Kegagalan /me TIDAK lagi memicu redirect
 *    ke login (itulah penyebab loop sebelumnya); yang tampil adalah kartu penjelasan.
 */
export default function SimanrisShell({ children }: SimanrisShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { user, loading: authLoading } = useSelector(
    (state: RootState) => state.auth,
  );
  const [portalChecked, setPortalChecked] = useState(false);
  const [actorHeadersReady, setActorHeadersReady] = useState(false);

  useEffect(() => {
    if (user) {
      setPortalChecked(true);
      return;
    }
    void dispatch(getUser()).finally(() => setPortalChecked(true));
    // Sengaja hanya sekali saat halaman SIMANRIS dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Header X-Actor-* hanya dibaca backend dalam mode pengembangan lokal
  // (identitas produksi selalu dari cookie JWT). Dipasang sebelum /me dipanggil.
  useEffect(() => {
    if (!user) return;
    setSimanrisActorHeaders({
      id: user.id ?? null,
      name: user.name ?? null,
      email: user.email ?? null,
    });
    setActorHeadersReady(true);
  }, [user]);

  const loginHref = `/login?redirectUrl=${encodeURIComponent(pathname || "/simanris/dashboard")}`;
  const notLoggedIn = portalChecked && !authLoading && !user;

  useEffect(() => {
    if (notLoggedIn) {
      clearStoredWorkspace();
      router.replace(loginHref);
    }
  }, [notLoggedIn, router, loginHref]);

  // Font dipasang di luar provider: pop-up dan pesan singkat dirender di samping kerangka, bukan di dalamnya.
  return (
    <div style={{ fontFamily: SIMANRIS_FONT_FAMILY }}>
      <SimanrisActorProvider enabled={Boolean(user) && actorHeadersReady}>
        <ToastProvider>
          <ConfirmProvider>
            <TaskProvider>
              <SimanrisShellInner loginHref={loginHref}>{children}</SimanrisShellInner>
            </TaskProvider>
          </ConfirmProvider>
        </ToastProvider>
      </SimanrisActorProvider>
    </div>
  );
}

function SimanrisShellInner({
  children,
  loginHref,
}: SimanrisShellProps & { loginHref: string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useSelector((state: RootState) => state.auth);
  const { me, status, errorMessage, refresh, canSwitchWorkspace } = useSimanrisActor();

  const switching = pathname === WORKSPACE_PATH;
  const [guideOpen, setGuideOpen] = useState(false);
  const guide = status === "ready" && !switching && isSimanrisPathAllowed(me, pathname) ? statusGuideFor(pathname) : null;
  const pageMeta = resolveSimanrisPageMeta(pathname);

  const userDisplayName = me?.name || user?.name || user?.email || null;

  return (
    <div className="simanris-glass min-h-screen text-slate-900">
      <SidebarSimanris
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="min-h-screen min-w-0 lg:ml-64 xl:ml-72 flex flex-col">
        <SimanrisHeader
          title={pageMeta.title}
          description={pimpinanDescription(me, pathname) ?? pageMeta.description}
          onOpenGuide={guide ? () => setGuideOpen(true) : undefined}
          onOpenMenu={() => setMobileOpen(true)}
          userName={user ? user.call_name?.trim() || greetingName(userDisplayName) : null}
          me={status === "ready" ? me : null}
        />

        <main className="flex-1 min-w-0 px-3.5 sm:px-5 lg:px-6 pt-5 pb-6">
          {status === "ready" ? (
            switching ? <WorkspaceSwitch /> : isSimanrisPathAllowed(me, pathname) ? children : <MenuNotAvailable canSwitch={canSwitchWorkspace} />
          ) : (
            <SessionGate
              status={status}
              message={errorMessage}
              loginHref={loginHref}
              hasPortalUser={Boolean(user)}
              onRetry={() => void refresh()}
            />
          )}
        </main>

        <div className="px-3.5 sm:px-5 lg:px-6 pb-4">
          <FooterUserArea />
        </div>
      </div>

      {guideOpen && guide && <StatusGuideModal items={guide} onClose={() => setGuideOpen(false)} />}
    </div>
  );
}

/** Halaman yang tidak termasuk menu aktor (mis. dibuka lewat URL langsung). */
function MenuNotAvailable({ canSwitch }: { canSwitch: boolean }) {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-6 text-center shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
      <p className="text-sm font-semibold text-slate-800">Halaman ini tidak tersedia untuk peran Anda.</p>
      {canSwitch && <p className="mt-1.5 text-sm text-slate-600">Coba ganti peran lewat pilihan aktor di kanan atas.</p>}
      <Link
        href="/simanris/dashboard"
        className="mt-4 inline-flex rounded-xl bg-[#005baa] px-4 py-2 text-sm font-semibold text-white hover:bg-[#004281]"
      >
        Ke Dashboard
      </Link>
    </div>
  );
}

function SessionGate({
  status,
  message,
  loginHref,
  hasPortalUser,
  onRetry,
}: {
  status: ReturnType<typeof useSimanrisActor>["status"];
  message: string | null;
  loginHref: string;
  hasPortalUser: boolean;
  onRetry: () => void;
}) {
  if (status === "loading" || (status === "unauthenticated" && !hasPortalUser)) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#005baa]" />
        <p className="text-sm">Memeriksa sesi Auth-BPOM...</p>
      </div>
    );
  }

  const title =
    status === "forbidden"
      ? "Akses SIMANRIS tidak tersedia untuk akun ini"
      : status === "unauthenticated"
        ? "Sesi login Anda belum dikenali server SIMANRIS"
        : "Tidak dapat terhubung ke server SIMANRIS";
  const hint =
    status === "unauthenticated"
      ? "Anda sudah login di portal, tetapi server SIMANRIS tidak dapat memverifikasi token. Coba lagi; bila tetap gagal, minta admin memastikan JWT_SECRET server SIMANRIS sama dengan Auth-BPOM."
      : null;

  return (
    <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
      <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" />
      <h2 className="mt-3 text-base font-bold text-slate-900">{title}</h2>
      {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {status !== "forbidden" && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </button>
        )}
        <Link
          href={loginHref}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#005baa] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004281]"
        >
          <LogIn className="h-3.5 w-3.5" />
          Login ulang
        </Link>
      </div>
    </div>
  );
}

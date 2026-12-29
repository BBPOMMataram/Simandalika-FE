"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, MoreHorizontal, Search, UserPlus } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import { useConfirm } from "../shared/ConfirmDialog";
import { useToast } from "../shared/Toast";
import { Pagination, ReadOnlyBanner, inputClass, primaryButton } from "../proposal/shared";
import { NoticeBar, RoleBadge, type Notice } from "./common";
import { UserRoleModal, type RoleTarget } from "./UserRoleModal";
import { MANAGED_USER_ROLE_LABELS, type ManagedUser, type ManagedUserListData } from "../types";

interface RowAction {
  label: string;
  danger?: boolean;
  run: () => void;
}

/** Kelola User (PIC Balai): satu daftar orang yang memegang peran di SIMANRIS. */
export function KelolaUserView() {
  const { can } = useSimanrisActor();
  const canView = can("user.manage");
  const canAppointPicBalai = can("admin.manage");
  const confirmAction = useConfirm();
  const toast = useToast();

  const [data, setData] = useState<ManagedUserListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [role, setRole] = useState("");
  const [functionId, setFunctionId] = useState("");
  const [page, setPage] = useState(1);
  /** null = tertutup; { user: null } = Tambah User. */
  const [editing, setEditing] = useState<{ user: RoleTarget | null } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await simanrisApi.listManagedUsers({ search: debounced, role, function_id: functionId, page, per_page: 20 }));
    } catch (err) {
      setNotice({ type: "error", text: extractApiErrorMessage(err, "Gagal memuat daftar pengguna.") });
    } finally {
      setLoading(false);
    }
  }, [debounced, role, functionId, page]);

  useEffect(() => {
    if (canView) void load();
  }, [canView, load]);

  if (!canView) {
    return <ReadOnlyBanner>Menu Kelola User hanya untuk PIC Balai.</ReadOnlyBanner>;
  }

  const release = async (user: ManagedUser, label: string, onConfirm: () => Promise<unknown>) => {
    setNotice(null);
    try {
      const ok = await confirmAction({
        action: "danger",
        title: `Lepas peran ${label} dari ${user.name}?`,
        message: "Hak akses peran ini langsung dicabut. Akun dan peran lainnya tidak berubah.",
        confirmLabel: "Ya, lepas peran",
        onConfirm,
      });
      if (!ok) return;
      toast.success(`Peran ${label} dilepas dari ${user.name}.`);
      void load();
    } catch (err) {
      setNotice({ type: "error", text: extractApiErrorMessage(err, "Gagal melepas peran.") });
    }
  };

  const actionsFor = (user: ManagedUser): RowAction[] => {
    const releases: RowAction[] = user.pic_functions.map((f) => ({
      label: `Lepas PIC Fungsi ${f.name}`,
      danger: true,
      run: () => void release(user, `PIC Fungsi ${f.name}`, () => simanrisApi.releasePicFungsi(f.id, user.id)),
    }));
    const adminId = user.admin_record_id;
    if (canAppointPicBalai && adminId !== null) {
      releases.push({
        label: "Lepas PIC Balai",
        danger: true,
        run: () => void release(user, "PIC Balai", () => simanrisApi.toggleAdmin(adminId)),
      });
    }
    // Baris Katim murni hanya dibaca; perannya berasal dari data kepegawaian.
    if (user.roles.length === 1 && user.roles[0] === "katim") return [];
    const edit: RowAction[] = user.is_active ? [{ label: "Ubah peran", run: () => setEditing({ user }) }] : [];
    return [...edit, ...releases];
  };

  const crowded = data?.functions.filter((f) => f.pics.length > 1) ?? [];

  return (
    <div className="space-y-4">
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      {data && !data.team_schema_ready && (
        <ReadOnlyBanner>PIC Fungsi belum bisa diatur karena pembaruan data pegawai belum dijalankan. Hubungi admin sistem.</ReadOnlyBanner>
      )}
      {crowded.length > 0 && (
        <ReadOnlyBanner>
          Lebih dari satu PIC Fungsi di {crowded.map((f) => `${f.name} (${f.pics.map((p) => p.name).join(", ")})`).join("; ")}. Lepas salah satunya
          supaya tersisa satu orang.
        </ReadOnlyBanner>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-9`} placeholder="Cari nama, email, atau NIP" aria-label="Cari pengguna" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className={`${inputClass} sm:w-44`} aria-label="Filter peran" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">Semua peran</option>
          {Object.entries(MANAGED_USER_ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select className={`${inputClass} sm:w-44`} aria-label="Filter fungsi" value={functionId} onChange={(e) => { setFunctionId(e.target.value); setPage(1); }}>
          <option value="">Semua fungsi</option>
          {data?.functions.map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <button type="button" className={primaryButton} disabled={!data} onClick={() => setEditing({ user: null })}>
          <UserPlus className="h-4 w-4" /> Tambah User
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
            <tr>
              <th className="px-5 py-3">Nama</th>
              <th className="px-5 py-3">Fungsi</th>
              <th className="px-5 py-3">Peran</th>
              <th className="px-5 py-3">Status akun</th>
              <th className="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {!data && loading && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#005baa]" />
                </td>
              </tr>
            )}
            {data?.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">Tidak ada pengguna untuk filter ini.</td>
              </tr>
            )}
            {data?.items.map((user) => {
              const actions = actionsFor(user);
              return (
                <tr key={user.id}>
                  <td className="px-5 py-3.5 font-semibold text-slate-800">{user.name}</td>
                  <td className="px-5 py-3.5 text-slate-600">{user.function_name ?? "Belum ada"}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {user.roles.map((r) => <RoleBadge key={r} role={r} />)}
                    </div>
                    {user.pic_functions.some((f) => f.id !== user.function_id) && (
                      <p className="mt-1 text-xs text-slate-500">PIC untuk {user.pic_functions.map((f) => f.name).join(", ")}</p>
                    )}
                  </td>
                  <td className={`px-5 py-3.5 ${user.is_active ? "text-green-700" : "text-red-700"}`}>{user.is_active ? "Aktif" : "Nonaktif"}</td>
                  <td className="px-5 py-3.5 text-right">
                    {actions.length > 0 ? (
                      <RowMenu label={`Aksi untuk ${user.name}`} actions={actions} />
                    ) : (
                      <span className="text-xs text-slate-500">
                        {user.roles.includes("katim") ? "Diatur di data kepegawaian" : "Diatur Superadmin"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {data && <Pagination pagination={data.pagination} onPage={setPage} />}

      {editing && data && (
        <UserRoleModal
          user={editing.user}
          functions={data.functions}
          canAppointPicBalai={canAppointPicBalai}
          picFungsiReady={data.team_schema_ready}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            toast.success(message);
            void load();
          }}
          onStale={() => void load()}
        />
      )}
    </div>
  );
}

/** Menu ⋯ per baris. Posisinya fixed supaya tidak terpotong oleh tabel yang bisa digulir. */
function RowMenu({ label, actions }: { label: string; actions: RowAction[] }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);

  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [pos]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        onClick={(e) => {
          e.stopPropagation();
          const r = e.currentTarget.getBoundingClientRect();
          const height = actions.length * 40 + 12;
          const top = r.bottom + height > window.innerHeight ? r.top - height - 4 : r.bottom + 4;
          setPos(pos ? null : { top, right: document.documentElement.clientWidth - r.right });
        }}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {pos && (
        <div role="menu" style={pos} className="fixed z-40 min-w-48 rounded-xl bg-white py-1.5 text-left shadow-[0_8px_24px_rgba(15,23,42,0.14)]">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              role="menuitem"
              onClick={a.run}
              className={`block h-10 w-full px-4 text-left text-sm font-medium hover:bg-slate-50 ${a.danger ? "text-red-700" : "text-slate-700"}`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

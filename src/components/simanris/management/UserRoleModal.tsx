"use client";

import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useConfirm } from "../shared/ConfirmDialog";
import { useUnsavedChanges } from "../shared/useUnsavedChanges";
import { Modal, inputClass, primaryButton, secondaryButton } from "../proposal/shared";
import type { ManagedUserFunction, SimanrisEmployeeCandidate } from "../types";

export interface RoleTarget {
  id: string;
  name: string;
  function_id: number | null;
  function_name: string | null;
  roles?: string[];
}

type Role = "pic_fungsi" | "pic_balai";

/** Tambah User / Ubah peran: pilih pegawai aktif, lalu peran (dan fungsi untuk PIC Fungsi). */
export function UserRoleModal({
  user,
  functions,
  canAppointPicBalai,
  picFungsiReady,
  onClose,
  onSaved,
  onStale,
}: {
  /** null = pegawai dipilih lewat pencarian. */
  user: RoleTarget | null;
  functions: ManagedUserFunction[];
  canAppointPicBalai: boolean;
  picFungsiReady: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
  /** Pemegang peran berubah di server: muat ulang daftar supaya konfirmasi memakai data terbaru. */
  onStale: () => void;
}) {
  const confirmAction = useConfirm();
  const [person, setPerson] = useState<RoleTarget | null>(user);
  const [role, setRole] = useState<Role>("pic_fungsi");
  const [functionId, setFunctionId] = useState<number | null>(user?.function_id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const { confirmLeave } = useUnsavedChanges(dirty);

  const requestClose = async () => {
    if (await confirmLeave()) onClose();
  };

  const pick = (p: RoleTarget | null) => {
    setPerson(p);
    setFunctionId(p?.function_id ?? null);
    setDirty(p !== null);
    setError(null);
  };

  const target = functions.find((f) => f.id === functionId) ?? null;
  const others = target?.pics.filter((p) => p.user_id !== person?.id) ?? [];
  const already =
    person !== null &&
    (role === "pic_balai" ? Boolean(person.roles?.includes("pic_balai")) : Boolean(target?.pics.some((p) => p.user_id === person.id)) && others.length === 0);
  const crossFunction = role === "pic_fungsi" && person?.function_id != null && target !== null && person.function_id !== target.id;
  const canSave = person !== null && !already && (role === "pic_balai" || (target !== null && picFungsiReady));

  const save = async () => {
    if (!person || !canSave) return;
    setError(null);
    const names = others.map((o) => o.name).join(", ");
    try {
      const ok =
        role === "pic_balai"
          ? await confirmAction({
              action: "status",
              title: `Jadikan ${person.name} PIC Balai?`,
              message: "PIC Balai dapat mengelola pengguna, data Excel, dan jadwal untuk semua fungsi.",
              confirmLabel: "Ya, jadikan PIC Balai",
              onConfirm: () => simanrisApi.assignAdmin(person.id),
            })
          : await confirmAction({
              action: "status",
              title: others.length ? `Ganti PIC Fungsi ${target?.name} dari ${names} ke ${person.name}?` : `Jadikan ${person.name} PIC Fungsi ${target?.name}?`,
              message: (
                <>
                  {others.length > 0 && <>Hak akses {names} sebagai PIC Fungsi {target?.name} langsung dicabut. </>}
                  {person.name} dapat mengisi pengujian dan memproses usulan risiko fungsi {target?.name}.
                  {crossFunction && <> Pegawai ini berasal dari fungsi {person.function_name}.</>}
                </>
              ),
              confirmLabel: others.length ? "Ya, ganti PIC" : "Ya, jadikan PIC Fungsi",
              onConfirm: () =>
                simanrisApi.assignPicFungsi(target!.id, {
                  auth_user_id: person.id,
                  replace: others.length > 0,
                  allow_cross_function: crossFunction,
                }),
            });
      if (ok) onSaved(role === "pic_balai" ? `${person.name} menjadi PIC Balai.` : `${person.name} menjadi PIC Fungsi ${target?.name}.`);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal menyimpan peran."));
      onStale();
    }
  };

  const roleOption = (value: Role, label: string, desc: string, disabled = false) => (
    <label
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${role === value ? "border-[#005baa] bg-[#eef5fc]" : "border-slate-200"} ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      <input type="radio" name="peran" className="mt-1 accent-[#005baa]" checked={role === value} disabled={disabled} onChange={() => { setRole(value); setDirty(true); setError(null); }} />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{desc}</span>
      </span>
    </label>
  );

  return (
    <Modal
      title={user ? `Ubah peran ${user.name}` : "Tambah User"}
      onClose={() => void requestClose()}
      footer={
        <>
          <button type="button" className={secondaryButton} onClick={() => void requestClose()}>Batal</button>
          <button type="button" className={primaryButton} disabled={!canSave} onClick={() => void save()}>Simpan</button>
        </>
      }
    >
      <div className="space-y-5">
        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

        {!user && (
          <div>
            <p className="mb-1.5 text-sm font-semibold text-slate-700">Pegawai</p>
            {person ? (
              <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <span>
                  <span className="block font-semibold text-slate-800">{person.name}</span>
                  <span className="text-xs text-slate-500">{person.function_name ?? "Belum ada fungsi"}</span>
                </span>
                <button type="button" className="text-sm font-semibold text-[#005baa] hover:underline" onClick={() => pick(null)}>Ganti</button>
              </div>
            ) : (
              <EmployeeSearch
                onPick={(c) => pick({ id: c.id, name: c.name, function_id: c.simanris_function_id, function_name: functions.find((f) => f.id === c.simanris_function_id)?.name ?? c.auth_fungsi_name })}
              />
            )}
          </div>
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-slate-700">Peran</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {roleOption("pic_fungsi", "PIC Fungsi", "Satu orang per fungsi")}
            {roleOption("pic_balai", "PIC Balai", canAppointPicBalai ? "Mengelola semua fungsi" : "Hanya Superadmin yang dapat menunjuk", !canAppointPicBalai)}
          </div>
        </fieldset>

        {role === "pic_fungsi" && (
          <label className="block text-sm font-semibold text-slate-700">
            Fungsi
            <select className={`${inputClass} mt-1.5 font-normal`} value={functionId ?? ""} onChange={(e) => { setFunctionId(e.target.value ? Number(e.target.value) : null); setDirty(true); setError(null); }}>
              <option value="">Pilih fungsi</option>
              {functions.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
            {target && (
              <span className="mt-1.5 block text-xs font-normal text-slate-500">
                {already ? `${person?.name} sudah menjadi PIC Fungsi ini.` : others.length ? `PIC saat ini: ${others.map((o) => o.name).join(", ")}. Akan digantikan.` : "Belum ada PIC di fungsi ini."}
              </span>
            )}
          </label>
        )}
        {role === "pic_balai" && already && <p className="text-xs text-slate-500">{person?.name} sudah menjadi PIC Balai.</p>}
      </div>
    </Modal>
  );
}

function EmployeeSearch({ onPick }: { onPick: (c: SimanrisEmployeeCandidate) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SimanrisEmployeeCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const term = query.trim();

  useEffect(() => {
    setResults(null);
    setError(null);
    if (term.length < 2) return;
    let alive = true;
    const t = setTimeout(() => {
      simanrisApi
        .searchTeamCandidates(term)
        .then((rows) => alive && setResults(rows))
        .catch((err) => alive && setError(extractApiErrorMessage(err, "Gagal mencari pegawai.")));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [term]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input autoFocus className={`${inputClass} pl-9`} placeholder="Ketik nama, email, atau NIP" aria-label="Cari pegawai" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
      {term.length >= 2 && !results && !error && (
        <p className="flex items-center gap-1.5 text-xs text-slate-500"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Mencari…</p>
      )}
      {results?.length === 0 && <p className="text-xs text-slate-500">Tidak ada pegawai aktif yang cocok.</p>}
      {results && results.length > 0 && (
        <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
          {results.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onPick(c)} className="w-full px-4 py-2.5 text-left text-sm hover:bg-slate-50">
                <span className="block font-semibold text-slate-800">{c.name}</span>
                <span className="block text-xs text-slate-500">{c.auth_fungsi_name ?? "Belum ada fungsi"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

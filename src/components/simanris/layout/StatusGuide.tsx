"use client";

import { CircleHelp } from "lucide-react";
import { Modal, primaryButton } from "../proposal/shared";
import { RISK_PROPOSAL_STATUS_STYLES } from "../proposal/RiskProposalStages";
import { TESTING_STATUS_STYLES } from "../testing/testing-status-badge";
import { MANRIS_VERIFICATION_LABELS, MANRIS_VERIFICATION_STYLES, RISK_PROPOSAL_STATUS_LABELS, TESTING_STATUS_LABELS } from "../types";

type GuideItem = { label: string; style: string; text: string };

const proposal = (status: keyof typeof RISK_PROPOSAL_STATUS_LABELS, text: string): GuideItem => ({
  label: RISK_PROPOSAL_STATUS_LABELS[status],
  style: RISK_PROPOSAL_STATUS_STYLES[status],
  text,
});

const testing = (status: keyof typeof TESTING_STATUS_LABELS, text: string): GuideItem => ({
  label: TESTING_STATUS_LABELS[status],
  style: TESTING_STATUS_STYLES[status],
  text,
});

const manris = (status: keyof typeof MANRIS_VERIFICATION_LABELS, text: string): GuideItem => ({
  label: MANRIS_VERIFICATION_LABELS[status],
  style: MANRIS_VERIFICATION_STYLES[status],
  text,
});

const APPROVED = proposal("approved", "Levelnya 16 ke atas, jadi masuk Manris tingkat Balai.");
const MANAGED = proposal("managed", "Levelnya di bawah 16, jadi ditangani fungsi sendiri. Rencananya diisi di menu Risiko Fungsi.");

const PROPOSAL_GUIDE: GuideItem[] = [
  proposal("submitted", "Usulan baru dikirim dan menunggu diperiksa PIC Fungsi."),
  proposal("forwarded", "Draf sudah masuk ke semua Katim fungsi untuk disetujui."),
  proposal("pending", "Sebagian Katim sudah setuju, sisanya masih ditunggu."),
  proposal("endorsed", "Semua Katim sudah setuju, usulan dibahas di rapat dan menunggu hasilnya."),
  APPROVED,
  MANAGED,
  proposal("revision", "Katim meminta PIC Fungsi memperbaiki drafnya."),
  proposal("rejected", "Usulan belum bisa dilanjutkan. Pengusul bisa memperbaiki lalu mengirim ulang, atau menghapusnya."),
  proposal("accepted", "Usulan dari cara kerja sebelumnya, hanya bisa dibaca."),
];

const TESTING_GUIDE: GuideItem[] = [
  testing("not_started", "Hasil pengujian belum diisi sama sekali."),
  testing("draft", "Sudah mulai diisi, tetapi belum ditandai selesai."),
  testing("waiting", "Sudah selesai diisi dan menunggu diperiksa PIC Balai."),
  testing("revision", "PIC Balai meminta isiannya diperbaiki, lihat catatannya."),
  testing("approved", "Sudah diperiksa dan disetujui PIC Balai, isiannya terkunci."),
];

const GUIDES: Record<string, GuideItem[]> = {
  "/simanris/usulan-risiko": PROPOSAL_GUIDE,
  "/simanris/usulan-manris": [
    manris("pending", "Usulan Manris sudah diisi Katim dan menunggu diperiksa PIC Balai."),
    manris("verified", "Usulan Manris sudah diperiksa dan disetujui PIC Balai."),
    manris("revision", "PIC Balai meminta isiannya diperbaiki, lihat catatannya."),
  ],
  "/simanris/entry-pengujian": TESTING_GUIDE,
  "/simanris/daftar-entry-pengujian": TESTING_GUIDE,
};

/** Penjelasan status untuk halaman ini; null bila halamannya tidak memakai status. */
export function statusGuideFor(pathname: string | null): GuideItem[] | null {
  const key = Object.keys(GUIDES).find((k) => pathname === k || pathname?.startsWith(`${k}/`));
  return key ? GUIDES[key] : null;
}

export function StatusGuideButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className="inline-flex items-center gap-1.5 rounded-full bg-[#dfebf8] px-3 py-1 text-xs font-semibold text-[#004281] transition-colors hover:bg-[#005baa] hover:text-white"
    >
      <CircleHelp className="h-3.5 w-3.5" /> Arti status
    </button>
  );
}

export function StatusGuideModal({ items, onClose }: { items: GuideItem[]; onClose: () => void }) {
  return (
    <Modal
      title="Arti status"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} autoFocus className={primaryButton}>
          Mengerti
        </button>
      }
    >
      <dl className="divide-y divide-slate-200">
        {items.map((item) => (
          <div key={item.label} className="grid gap-1.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[170px_1fr] sm:items-center">
            <dt>
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.style}`}>{item.label}</span>
            </dt>
            <dd className="text-sm text-slate-700">{item.text}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}

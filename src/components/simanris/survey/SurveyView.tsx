"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardCheck, History, Loader2, ShieldCheck } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import type { SurveyCampaignSummary } from "../types";
import { CampaignPicker, SurveyTabs, type SurveyTab } from "./shared";
import { SurveyFillForm } from "./SurveyFillForm";
import { SurveyHistoryPanel } from "./SurveyHistoryPanel";
import { SurveyManagePanel } from "./SurveyManagePanel";

type TabKey = "isi" | "riwayat" | "kelola";

/**
 * Menu Survei MR (mengisi dan mengatur survei; hasilnya ada di menu Laporan Survei):
 * - Isi Survei         : semua pegawai (sekali per periode, anonim)
 * - Riwayat Isian Saya : semua pegawai, hanya jawaban milik sendiri (hanya-baca)
 * - Kelola Survei      : PIC Balai
 */
export function SurveyView() {
  const { can } = useSimanrisActor();
  const canManage = can("survey.manage");

  const [campaigns, setCampaigns] = useState<SurveyCampaignSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tab, setTab] = useState<TabKey>("isi");
  // Kampanye yang langsung dibuka di tab riwayat (dari tombol "Lihat Jawaban Saya").
  const [historyCampaignId, setHistoryCampaignId] = useState<number | null>(null);
  const [historyNonce, setHistoryNonce] = useState(0);

  const openHistory = useCallback((campaignId?: number) => {
    setHistoryCampaignId(campaignId ?? null);
    setHistoryNonce((n) => n + 1);
    setTab("riwayat");
  }, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    setError(null);
    try {
      const list = await simanrisApi.listSurveys();
      setCampaigns(list);
      setSelectedId((current) => {
        if (current && list.some((c) => c.id === current)) return current;
        const preferred = list.find((c) => c.status === "open") ?? list[0];
        return preferred?.id ?? null;
      });
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat daftar survei."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const selected = useMemo(() => campaigns.find((c) => c.id === selectedId) ?? null, [campaigns, selectedId]);

  const tabs: SurveyTab<TabKey>[] = [
    { key: "isi", label: "Isi Survei", icon: ClipboardCheck, show: true },
    { key: "riwayat", label: "Riwayat Isian Saya", icon: History, show: true },
    { key: "kelola", label: "Kelola Survei", icon: ShieldCheck, show: canManage },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-[#005baa]" /> Memuat survei...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <SurveyTabs tabs={tabs} active={tab} onSelect={(key) => (key === "riwayat" ? openHistory() : setTab(key))} />

      {tab === "isi" && (
        <CampaignPicker campaigns={campaigns} selected={selected} onSelect={setSelectedId} emptyText="Belum ada kampanye survei yang dibuka.">
          {selected?.has_submitted ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">Sudah mengisi</span>
          ) : (
            selected?.has_submitted_in_period && (
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
                Periode {selected.year} sudah diisi
              </span>
            )
          )}
        </CampaignPicker>
      )}

      {tab === "isi" &&
        (selected ? (
          <SurveyFillForm
            key={selected.id}
            campaignId={selected.id}
            onSubmitted={() => void loadCampaigns()}
            onViewHistory={openHistory}
          />
        ) : (
          <p className="py-10 text-center text-sm text-slate-500">Belum ada survei untuk diisi.</p>
        ))}

      {tab === "riwayat" && (
        <SurveyHistoryPanel key={historyNonce} initialCampaignId={historyCampaignId} onGoFill={() => setTab("isi")} />
      )}

      {tab === "kelola" && canManage && <SurveyManagePanel campaigns={campaigns} onChanged={() => void loadCampaigns()} />}
    </div>
  );
}

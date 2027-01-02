"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart3, FileText, Loader2, Users } from "lucide-react";
import { extractApiErrorMessage, simanrisApi } from "../lib/simanrisApi";
import { useSimanrisActor } from "../context/SimanrisActorContext";
import type { SurveyCampaignDetail, SurveyCampaignSummary } from "../types";
import { useConfirm } from "../shared/ConfirmDialog";
import { SurveyReportPanel } from "./report/SurveyReportPanel";
import { CampaignPicker, SurveyTabs, type SurveyTab } from "./shared";
import { SurveyResponsesPanel } from "./SurveyResponsesPanel";
import { SurveyResultsPanel } from "./SurveyResultsPanel";

type TabKey = "hasil" | "respons" | "laporan";

/**
 * Menu Laporan Survei (membaca hasil; mengisi dan mengatur survei ada di menu Survei MR):
 * - Ringkasan Hasil   : yang berizin melihat hasil (PIC Balai, Pimpinan)
 * - Jawaban Responden : sama, nama selalu "Anonim #n"
 * - Susun Laporan     : PIC Balai, lalu unduh PDF/Word
 */
export function SurveyReportView() {
  const { can } = useSimanrisActor();
  const canManage = can("survey.manage");

  const [campaigns, setCampaigns] = useState<SurveyCampaignSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [identity, setIdentity] = useState<SurveyCampaignDetail["identity_config"] | null>(null);
  const [tab, setTab] = useState<TabKey>("hasil");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Draf laporan yang belum disimpan tidak boleh hilang hanya karena pindah tab atau kampanye.
  const [reportDirty, setReportDirty] = useState(false);
  const confirmAction = useConfirm();

  const leaveReport = async (go: () => void) => {
    const ok =
      !reportDirty ||
      (await confirmAction({
        action: "danger",
        title: "Laporan belum disimpan. Tetap pindah?",
        message: "Perubahan laporan yang belum disimpan akan hilang.",
        confirmLabel: "Ya, pindah",
        cancelLabel: "Lanjut menyusun",
      }));
    if (ok) go();
  };

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      // Draf belum pernah dibuka, jadi belum punya hasil.
      const list = (await simanrisApi.listSurveys()).filter((c) => c.status !== "draft");
      setCampaigns(list);
      // ?kampanye=ID dikirim tombol "Lihat Hasil" di menu Survei MR.
      const asked = Number(new URLSearchParams(window.location.search).get("kampanye"));
      const preferred = list.find((c) => c.id === asked) ?? list.find((c) => c.response_count > 0) ?? list[0];
      setSelectedId(preferred?.id ?? null);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Gagal memuat daftar survei."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo(() => campaigns.find((c) => c.id === selectedId) ?? null, [campaigns, selectedId]);

  // Pilihan saringan fungsi dan masa kerja.
  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    setIdentity(null);
    simanrisApi
      .getSurvey(selectedId)
      .then((d) => active && setIdentity(d.identity_config))
      .catch(() => active && setIdentity(null));
    return () => {
      active = false;
    };
  }, [selectedId]);

  const tabs: SurveyTab<TabKey>[] = [
    { key: "hasil", label: "Ringkasan Hasil", icon: BarChart3, show: true },
    { key: "respons", label: "Jawaban Responden", icon: Users, show: true },
    { key: "laporan", label: "Susun Laporan", icon: FileText, show: canManage },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-[#005baa]" /> Memuat hasil survei...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
        {error}{" "}
        <button type="button" onClick={() => void load()} className="font-semibold underline">
          Coba lagi
        </button>
      </div>
    );
  }

  const filterOptions = { functionOptions: identity?.function_options ?? [], tenureOptions: identity?.tenure_options ?? [] };

  return (
    <div className="space-y-4">
      <CampaignPicker
        campaigns={campaigns}
        selected={selected}
        onSelect={(id) => void leaveReport(() => setSelectedId(id))}
        emptyText="Belum ada survei yang pernah dibuka, jadi belum ada hasilnya."
      />
      {selected && (
        <>
          <SurveyTabs tabs={tabs} active={tab} onSelect={(key) => void leaveReport(() => setTab(key))} />
          {tab === "hasil" && <SurveyResultsPanel key={selected.id} campaign={selected} {...filterOptions} />}
          {tab === "respons" && <SurveyResponsesPanel key={selected.id} campaign={selected} {...filterOptions} />}
          {tab === "laporan" && canManage && <SurveyReportPanel key={selected.id} campaign={selected} onDirtyChange={setReportDirty} />}
        </>
      )}
    </div>
  );
}

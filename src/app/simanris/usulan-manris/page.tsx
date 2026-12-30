import { ManrisProposalView } from "@/components/simanris/proposal/ManrisProposalView";

export const metadata = {
  title: "Usulan Manris — SIMANRIS BBPOM di Mataram",
  description: "Laporan jumlah risiko tiap fungsi dengan acuan periode sebelumnya, beserta rekap hasil rapat.",
};

export default function SimanrisUsulanManrisPage() {
  return <ManrisProposalView />;
}

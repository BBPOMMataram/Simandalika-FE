import { SurveyReportView } from "@/components/simanris/survey/SurveyReportView";

export const metadata = {
  title: "Laporan Survei — SIMANRIS BBPOM di Mataram",
  description: "Hasil survei manajemen risiko, jawaban responden tanpa nama, dan penyusunan laporannya.",
};

export default function SimanrisLaporanSurveiPage() {
  return <SurveyReportView />;
}

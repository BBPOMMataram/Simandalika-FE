import { ManrisRecapView } from "@/components/simanris/proposal/ManrisRecapView";

export const metadata = {
  title: "Rekap Manris — SIMANRIS BBPOM di Mataram",
  description: "Rekap risiko tingkat Balai dan risiko yang dikelola fungsi, per periode.",
};

export default function SimanrisRekapManrisPage() {
  return <ManrisRecapView />;
}

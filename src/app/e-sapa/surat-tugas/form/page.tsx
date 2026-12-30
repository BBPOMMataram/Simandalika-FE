import MasterSuratTugas from "@/components/e-sapa/surat-tugas/SuratTugas";
import LayoutESapa from "@/components/e-sapa/layout/LayoutESapa";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Tambah Surat Tugas E-SAPA | BBPOM di Mataram",
    description: "Form Tambah Data Surat Tugas Elektronik Sistem Akuntabilitas Pertanggungjawaban Anggaran",
};

export default function SuratTugasFormPage() {
    return (
        <LayoutESapa>
            <MasterSuratTugas formOnly />
        </LayoutESapa>
    );
}

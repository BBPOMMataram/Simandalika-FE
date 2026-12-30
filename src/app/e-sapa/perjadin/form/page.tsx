import PerjadinComponent from "@/components/e-sapa/perjadin/Perjadin";
import LayoutESapa from "@/components/e-sapa/layout/LayoutESapa";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: "Tambah Perjadin E-SAPA | BBPOM di Mataram",
    description: "Form Tambah Data Perjalanan Dinas Elektronik Sistem Akuntabilitas Pertanggungjawaban Anggaran",
};

export default function PerjadinFormPage() {
    return (
        <LayoutESapa>
            <PerjadinComponent formOnly />
        </LayoutESapa>
    );
}

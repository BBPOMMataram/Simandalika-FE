import { redirect } from "next/navigation";

export default function ReportErrorRedirectPage() {
    redirect("/error-reports");
}

import { buildDailyReportData } from "@/lib/daily-report";
import { AdminReportViewer } from "@/components/AdminReportViewer";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const initialReport = await buildDailyReportData();
  return <AdminReportViewer initialReport={initialReport} />;
}

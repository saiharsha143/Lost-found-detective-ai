import ReportWizard from "@/components/ReportWizard";

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const params = await searchParams;
  return <ReportWizard initialStatus={params.status} />;
}

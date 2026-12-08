import { LotPassportClient } from "@/components/traceability/LotPassportClient";

export default async function TraceabilityLotPage({
  params,
}: {
  params: Promise<{ lotId: string }>;
}) {
  const { lotId } = await params;
  return <LotPassportClient lotId={decodeURIComponent(lotId)} />;
}

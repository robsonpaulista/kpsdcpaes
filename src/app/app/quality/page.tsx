import { Suspense } from "react";
import { QualityCenter } from "@/components/quality/QualityCenter";

export default function QualityPage() {
  return (
    <Suspense fallback={null}>
      <QualityCenter />
    </Suspense>
  );
}

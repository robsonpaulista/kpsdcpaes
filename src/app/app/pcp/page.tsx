import { Suspense } from "react";
import { ProductionOrdersList } from "@/components/pcp/ProductionOrdersList";

export default function PcpPage() {
  return (
    <Suspense
      fallback={
        <div className="dc-panel p-5 text-sm text-dc-text-secondary">
          Carregando ordens…
        </div>
      }
    >
      <ProductionOrdersList />
    </Suspense>
  );
}

import { ProductionSubnav } from "@/components/cockpit/ProductionSubnav";

export default function ProductionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4 lg:space-y-[18px]">
      <ProductionSubnav />
      {children}
    </div>
  );
}

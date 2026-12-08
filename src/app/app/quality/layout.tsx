import { CockpitShell } from "@/components/cockpit/CockpitShell";

export default function QualityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CockpitShell>{children}</CockpitShell>;
}

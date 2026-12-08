import { CockpitShell } from "@/components/cockpit/CockpitShell";
import { AppHomeClient } from "@/components/cockpit/AppHomeClient";

export default function AppHomePage() {
  return (
    <CockpitShell>
      <AppHomeClient />
    </CockpitShell>
  );
}

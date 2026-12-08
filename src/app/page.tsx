import { FactoryBackground } from "@/components/factory/FactoryBackground";
import { FactoryHero } from "@/components/factory/FactoryHero";

export default function HomePage() {
  return (
    <main className="factory-premium factory-fade-in relative min-h-dvh overflow-hidden bg-[#141310]">
      <FactoryBackground intensity="home" />
      <FactoryHero />
    </main>
  );
}

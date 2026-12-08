import { FactoryBrand } from "@/components/factory/FactoryBrand";
import { FactoryFeatureStrip } from "@/components/factory/FactoryFeatureStrip";
import { FactoryPrimaryButton } from "@/components/factory/FactoryPrimaryButton";

/**
 * Conteúdo principal da Home pública (Industrial Premium).
 */
export function FactoryHero() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col px-6 py-8 sm:px-10 lg:px-16 lg:py-12">
      <header className="factory-enter">
        <FactoryBrand size="lg" />
      </header>

      <div className="flex flex-1 flex-col justify-center py-12 lg:max-w-[640px] lg:py-16">
        <p className="factory-enter factory-enter-delay-1 font-display text-[12px] font-semibold uppercase tracking-[0.18em] text-[#B99460] sm:text-[13px]">
          Inteligência operacional
        </p>

        <h1 className="factory-enter factory-enter-delay-1 font-display mt-5 text-[clamp(2.5rem,6vw,4.75rem)] font-extrabold leading-[1.05] tracking-tight text-white">
          KPS DC Pães
        </h1>

        <p className="factory-enter factory-enter-delay-2 font-display mt-4 text-[clamp(1.25rem,2.8vw,2.15rem)] font-medium leading-snug tracking-tight text-white/90">
          Sistema operacional da fábrica.
        </p>

        <p className="factory-enter factory-enter-delay-2 mt-5 max-w-md text-[clamp(1rem,1.5vw,1.35rem)] leading-relaxed text-[#F6F5F2]/70">
          Do planejamento à rastreabilidade.
        </p>

        <div className="factory-enter factory-enter-delay-3 mt-9">
          <FactoryPrimaryButton href="/login" variant="gold" showArrow>
            Acessar plataforma
          </FactoryPrimaryButton>
        </div>
      </div>

      <footer className="factory-enter factory-enter-delay-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <FactoryFeatureStrip />
      </footer>
    </div>
  );
}

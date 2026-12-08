import type { ReactNode } from "react";
import { FactoryBackground } from "@/components/factory/FactoryBackground";
import { FactoryBrand } from "@/components/factory/FactoryBrand";

/**
 * Layout split do Login: área institucional (foto) + painel de autenticação.
 */
export function FactoryAuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="factory-premium factory-fade-in relative flex min-h-dvh bg-[#141310]">
      {/* Institucional — desktop ~60% */}
      <section className="relative hidden min-h-dvh w-[58%] overflow-hidden lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12 xl:px-16">
        <FactoryBackground intensity="login" />

        {/* Detalhes geométricos discretos */}
        <span
          aria-hidden
          className="pointer-events-none absolute left-6 top-6 h-8 w-8 border-l border-t border-[#B99460]/25"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-6 left-6 h-8 w-8 border-b border-l border-[#B99460]/25"
        />

        <div className="relative z-10">
          <FactoryBrand href="/" size="md" />
        </div>

        <div className="relative z-10 max-w-xl">
          <h1 className="font-display text-[clamp(2.25rem,3.8vw,3.5rem)] font-extrabold leading-[1.12] tracking-tight">
            <span className="block text-[#F6F5F2]">Precisão em cada</span>
            <span className="block text-[#D8B985]">etapa da produção.</span>
          </h1>
          <p className="mt-5 text-[17px] leading-relaxed text-[#F6F5F2]/70">
            Planejamento, execução e rastreabilidade.
          </p>
        </div>

        <p className="relative z-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F6F5F2]/45">
          KPS DC Pães · Factory OS
        </p>
      </section>

      {/* Autenticação — desktop ~40% / mobile full */}
      <section className="relative flex min-h-dvh w-full flex-col bg-[#F6F5F2] text-[#141310] lg:w-[42%] lg:rounded-l-[28px]">
        {/* Cabeçalho compacto no mobile */}
        <div className="relative overflow-hidden lg:hidden">
          <div className="relative h-[168px] sm:h-[200px]">
            <FactoryBackground intensity="login" />
            <div className="relative z-10 flex h-full flex-col justify-between px-6 py-5">
              <FactoryBrand href="/" size="sm" />
              <p className="font-display text-lg font-bold leading-snug text-[#F6F5F2]">
                Precisão em cada{" "}
                <span className="text-[#D8B985]">etapa da produção.</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:px-12">
          <div className="factory-enter w-full max-w-[420px]">{children}</div>
        </div>
      </section>
    </main>
  );
}

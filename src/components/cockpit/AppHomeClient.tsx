"use client";

import Image from "next/image";
import { useState } from "react";
import {
  FactoryDemoButton,
  FactoryDemoTour,
} from "./FactoryDemoTour";

/**
 * Página inicial pós-login — área limpa com a logomarca e o atalho Demo
 * do fluxo operacional (ERP → chão → qualidade → rastreio).
 */
export function AppHomeClient() {
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <>
      <div className="flex min-h-[calc(100vh-8rem)] flex-col items-center justify-center gap-8">
        <Image
          src="/brand/logomarca.png"
          alt="DC Pães"
          width={368}
          height={490}
          className="h-28 w-auto object-contain sm:h-36"
          priority
        />
        <FactoryDemoButton onClick={() => setDemoOpen(true)} />
      </div>
      <FactoryDemoTour open={demoOpen} onClose={() => setDemoOpen(false)} />
    </>
  );
}

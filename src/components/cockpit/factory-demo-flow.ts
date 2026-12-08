import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  ClipboardList,
  Factory,
  PackageCheck,
  ShieldCheck,
  Tablet,
  Wrench,
} from "lucide-react";

export type FactoryDemoStep = {
  id: string;
  title: string;
  summary: string;
  detail: string;
  href: string;
  cta: string;
  icon: LucideIcon;
};

/**
 * Fluxo conceitual do Factory OS — do ERP à rastreabilidade.
 * Não altera regras de negócio; só orienta o usuário pelos módulos reais.
 */
export const FACTORY_DEMO_STEPS: ReadonlyArray<FactoryDemoStep> = [
  {
    id: "erp",
    title: "Importar ordem de produção",
    summary: "A OP nasce no ERP da empresa.",
    detail:
      "O Factory OS sincroniza as ordens do sistema gestor. Aqui a OP é recebida, validada e preparada para a fábrica — sem duplicar o papel do ERP.",
    href: "/app/pcp",
    cta: "Abrir PCP",
    icon: ClipboardList,
  },
  {
    id: "release",
    title: "Liberar e gerar o lote",
    summary: "Configuração industrial e liberação.",
    detail:
      "No PCP, a equipe mapeia o produto, define a rota e libera a OP. O sistema gera o lote com snapshot da rota e a etiqueta/QR para o chão.",
    href: "/app/pcp",
    cta: "Ver programação",
    icon: PackageCheck,
  },
  {
    id: "floor",
    title: "Executar as etapas de produção",
    summary: "Do amassamento à embalagem.",
    detail:
      "No chão de fábrica, cada estação aponta início e fim da etapa. O lote caminha pela rota — pesagem, amasso, modelagem, fermentação, forno, resfriamento e embalagem.",
    href: "/app/floor",
    cta: "Abrir Floor",
    icon: Tablet,
  },
  {
    id: "quality",
    title: "Gestão de avarias e qualidade",
    summary: "Perdas, ocorrências e bloqueio de lote.",
    detail:
      "Durante o processo, perdas apontadas no Floor entram na Central de Qualidade. O setor analisa, registra ocorrências e, se necessário, bloqueia o lote até a liberação.",
    href: "/app/quality",
    cta: "Abrir Qualidade",
    icon: ShieldCheck,
  },
  {
    id: "equipment",
    title: "Equipamentos e disponibilidade",
    summary: "Monitor da planta e status das máquinas.",
    detail:
      "O módulo de equipamentos acompanha a planta 3D, paradas e manutenções. Assim a operação enxerga capacidade, riscos e o impacto no fluxo produtivo.",
    href: "/app/equipment",
    cta: "Abrir Equipamentos",
    icon: Wrench,
  },
  {
    id: "cockpit",
    title: "Acompanhar o processo produtivo",
    summary: "Visão geral e produção ao vivo.",
    detail:
      "No Cockpit, gestores acompanham filas, atenção operacional e o andamento dos lotes em tempo quase real — o pulso da fábrica em uma tela.",
    href: "/app/cockpit",
    cta: "Abrir Visão Geral",
    icon: Factory,
  },
  {
    id: "trace",
    title: "Rastrear o lote de ponta a ponta",
    summary: "Passaporte digital e auditoria.",
    detail:
      "Na Rastreabilidade, cada lote vira um passaporte: jornada das etapas, perdas, eventos, equipamentos e integridade dos registros — da OP ao produto final.",
    href: "/app/traceability",
    cta: "Abrir Rastreabilidade",
    icon: Boxes,
  },
];

import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  ClipboardList,
  Factory,
  GitBranch,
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
  /**
   * Item do menu lateral a destacar nesta etapa.
   * `null` = só abre/expande o menu (visão geral).
   */
  menuHref: string | null;
  /** Dica curta opcional (aba, seção). */
  menuTip?: string;
  /** Primeiro card: mostra o fluxograma dos processos. */
  showFlowchart?: boolean;
};

/**
 * Fluxo conceitual do Factory OS — do ERP à rastreabilidade.
 * Não altera regras de negócio; só orienta o usuário pelos módulos reais.
 */
export const FACTORY_DEMO_STEPS: ReadonlyArray<FactoryDemoStep> = [
  {
    id: "overview",
    title: "Fluxograma dos processos",
    summary: "Visão ponta a ponta do Factory OS.",
    detail:
      "A OP nasce no ERP da empresa, entra no PCP, vira lote no chão, passa por qualidade e equipamentos, e termina rastreada. Os próximos passos abrem o menu e destacam cada página.",
    href: "/app/pcp",
    cta: "Começar pelo PCP",
    icon: GitBranch,
    menuHref: null,
    menuTip: "Olhe o menu à esquerda — ele vai se abrir e destacar cada módulo.",
    showFlowchart: true,
  },
  {
    id: "erp",
    title: "Importar ordem de produção",
    summary: "A OP nasce no ERP da empresa.",
    detail:
      "O Factory OS sincroniza as ordens do sistema gestor. Aqui a OP é recebida, validada e preparada para a fábrica — sem duplicar o papel do ERP.",
    href: "/app/pcp",
    cta: "Abrir PCP",
    icon: ClipboardList,
    menuHref: "/app/pcp",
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
    menuHref: "/app/pcp",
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
    menuHref: "/app/floor",
    menuTip: "No menu, fica no final da lista — Chão de fábrica.",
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
    menuHref: "/app/quality",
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
    menuHref: "/app/equipment",
    menuTip: "O monitor 3D da planta fica em Visão Geral → aba Planta.",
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
    menuHref: "/app/cockpit",
    menuTip: "Produção ao vivo também em Produção, logo abaixo.",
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
    menuHref: "/app/traceability",
  },
];

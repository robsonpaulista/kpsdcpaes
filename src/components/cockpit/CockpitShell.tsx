"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import {
  Boxes,
  ChevronRight,
  ClipboardList,
  Factory,
  FileBarChart2,
  LayoutDashboard,
  Link2,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { AuditGuard } from "@/components/auth/AuditGuard";
import { AuthGate } from "@/components/auth/AuthGate";
import { FactoryLiveIndicator } from "@/components/factory/FactoryLiveIndicator";
import { FactorySyncStamp } from "@/components/factory/FactorySyncStamp";
import {
  resolveCockpitPageTitle,
} from "@/domain/cockpit/page-title";
import { COCKPIT_PLANT } from "@/domain/cockpit/plant-context";
import { formatHeaderDateTime } from "@/domain/cockpit/format-dashboard";
import { FactoryRoleProvider, useFactoryRole } from "@/hooks/useFactoryRole";
import {
  CockpitPageTitleProvider,
  useCockpitPageTitleState,
} from "@/hooks/useCockpitPageTitle";
import {
  DemoMenuSpotlightProvider,
  useDemoMenuSpotlight,
} from "@/hooks/useDemoMenuSpotlight";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import type { FactoryCapability } from "@/domain/access/roles";
import type { LucideIcon } from "lucide-react";

const SIDEBAR_KEY = "dc_cockpit_sidebar_collapsed";
const NARROW_MQ = "(max-width: 859px)";

type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  capability: FactoryCapability;
  exact?: boolean;
};

const NAV_OPS: ReadonlyArray<NavItem> = [
  {
    href: "/app/cockpit",
    label: "Visão Geral",
    short: "Visão",
    icon: LayoutDashboard,
    capability: "viewCockpit",
    exact: true,
  },
  {
    href: "/app/cockpit/production",
    label: "Produção",
    short: "Prod.",
    icon: Factory,
    capability: "viewCockpit",
  },
  {
    href: "/app/products",
    label: "Produtos",
    short: "Itens",
    icon: Package,
    capability: "viewCockpit",
  },
  {
    href: "/app/equipment",
    label: "Equipamentos",
    short: "Equip.",
    icon: Wrench,
    capability: "viewCockpit",
  },
  {
    href: "/app/pcp",
    label: "PCP",
    short: "PCP",
    icon: ClipboardList,
    capability: "viewPcp",
  },
  {
    href: "/app/quality",
    label: "Qualidade",
    short: "Qual.",
    icon: ShieldCheck,
    capability: "viewQuality",
  },
  {
    href: "/app/traceability",
    label: "Rastreabilidade",
    short: "Rastr.",
    icon: Boxes,
    capability: "viewTraceability",
  },
  {
    href: "/app/reports",
    label: "Relatórios",
    short: "Relat.",
    icon: FileBarChart2,
    capability: "viewCockpit",
  },
];

const NAV_ADMIN: ReadonlyArray<NavItem> = [
  {
    href: "/app/settings",
    label: "Configurações",
    short: "Config.",
    icon: Settings,
    capability: "viewSettings",
  },
  {
    href: "/app/settings/integrations/dev",
    label: "Integração",
    short: "Integ.",
    icon: Link2,
    capability: "syncIntegration",
  },
];

function navActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href;
  if (href === "/app/cockpit") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function readCollapsedPreference(): boolean | null {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_KEY);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    /* ignore */
  }
  return null;
}

function userInitials(email: string | null | undefined): string {
  if (!email) return "DC";
  const local = email.split("@")[0] ?? email;
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}

function CockpitShellInner({ children }: { children: React.ReactNode }) {
  const { role, setRole, can, roles, roleLabel, canManageRoles } =
    useFactoryRole();
  const { user } = useRequireAuth();
  const pathname = usePathname();
  const { active: demoSpotlightActive, href: demoHighlightHref } =
    useDemoMenuSpotlight();
  const opsNav = NAV_OPS.filter((item) => can(item.capability));
  const adminNav = NAV_ADMIN.filter((item) => can(item.capability));

  const [collapsed, setCollapsed] = useState(false);
  const [ready, setReady] = useState(false);
  const [stamp, setStamp] = useState(() => formatHeaderDateTime());

  useEffect(() => {
    const pref = readCollapsedPreference();
    const narrow = window.matchMedia(NARROW_MQ).matches;
    setCollapsed(pref ?? narrow);
    setReady(true);

    const mq = window.matchMedia(NARROW_MQ);
    const onChange = () => {
      const stored = readCollapsedPreference();
      if (stored != null) {
        setCollapsed(stored);
        return;
      }
      setCollapsed(mq.matches);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setStamp(formatHeaderDateTime()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!demoSpotlightActive || !demoHighlightHref) return;
    const id = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        `[data-demo-nav="${CSS.escape(demoHighlightHref)}"]`,
      );
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 220);
    return () => window.clearTimeout(id);
  }, [demoSpotlightActive, demoHighlightHref]);

  function toggleSidebar() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  async function handleSignOut() {
    await signOut(getFirebaseAuth());
  }

  const expanded = ready ? demoSpotlightActive || !collapsed : true;
  const initials = userInitials(user?.email);
  const { pageTitle: pageTitleOverride, pageSubtitle: pageSubtitleOverride } =
    useCockpitPageTitleState();
  const pageTitle =
    pageTitleOverride ?? resolveCockpitPageTitle(pathname);
  const headerSubtitle =
    pageSubtitleOverride ?? `${COCKPIT_PLANT.shiftLabel} · ${stamp}`;

  function renderNav(items: ReadonlyArray<NavItem>) {
    return items.map((item) => {
      const Icon = item.icon;
      const active = navActive(pathname, item.href, item.exact);
      const demoHighlight =
        demoSpotlightActive && demoHighlightHref === item.href;
      return (
        <Link
          key={item.href}
          href={item.href}
          title={item.label}
          data-active={active ? "true" : "false"}
          data-demo-nav={item.href}
          data-demo-highlight={demoHighlight ? "true" : "false"}
          className="dc-sidebar-nav-item"
        >
          <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
          {expanded ? (
            <span className="truncate">{item.label}</span>
          ) : (
            <span className="sr-only">{item.short}</span>
          )}
        </Link>
      );
    });
  }

  const floorDemoHighlight =
    demoSpotlightActive && demoHighlightHref === "/app/floor";

  return (
    <div className="dc-app-bg flex h-dvh overflow-hidden">
      <aside
        id="dc-cockpit-sidebar"
        className="dc-sidebar"
        data-collapsed={expanded ? "false" : "true"}
        data-demo-spotlight={demoSpotlightActive ? "true" : "false"}
        data-demo-has-target={
          demoSpotlightActive && demoHighlightHref ? "true" : "false"
        }
        aria-label="Navegação do Cockpit"
      >
        <div
          className={`dc-sidebar-header ${
            expanded ? "justify-start px-4" : "justify-center px-2"
          }`}
        >
          <button
            type="button"
            onClick={toggleSidebar}
            className={`inline-flex items-center rounded-[10px] transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] ${
              expanded ? "gap-3" : "justify-center"
            }`}
            title={expanded ? "Recolher menu" : "Expandir menu"}
            aria-label={expanded ? "Recolher menu" : "Expandir menu"}
            aria-expanded={expanded}
            aria-controls="dc-cockpit-sidebar"
          >
            <Image
              src="/brand/logomarca.png"
              alt=""
              width={expanded ? 44 : 32}
              height={expanded ? 58 : 42}
              className={
                expanded
                  ? "h-10 w-auto object-contain"
                  : "h-8 w-auto object-contain"
              }
              priority
            />
            {expanded ? (
              <span className="min-w-0 text-left leading-tight">
                <span className="block font-display text-[13px] font-extrabold tracking-[0.04em] text-[var(--factory-text-primary)]">
                  DC PÃES
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--factory-text-muted)]">
                  Factory OS
                </span>
              </span>
            ) : null}
          </button>
        </div>

        <nav
          className={`mt-3 flex flex-1 flex-col gap-0.5 overflow-y-auto pb-3 ${
            expanded ? "px-2.5" : "px-1.5"
          }`}
        >
          {renderNav(opsNav)}

          {adminNav.length > 0 ? (
            <>
              <div className="dc-sidebar-divider" />
              {renderNav(adminNav)}
            </>
          ) : null}

          <div className="dc-sidebar-divider" />

          <Link
            href="/app/floor"
            title="Chão de fábrica"
            data-demo-nav="/app/floor"
            data-demo-highlight={floorDemoHighlight ? "true" : "false"}
            className="dc-sidebar-nav-item"
          >
            <Factory className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
            {expanded ? (
              <span className="truncate">Chão de fábrica</span>
            ) : (
              <span className="sr-only">Floor</span>
            )}
          </Link>
        </nav>

        <div
          className={`mt-auto border-t border-[var(--factory-border)] p-2 ${
            expanded ? "px-2.5" : "px-1.5"
          }`}
        >
          <div
            className={`mb-1.5 flex items-center ${
              expanded ? "gap-2.5 px-1.5 py-1" : "justify-center py-1"
            }`}
          >
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--factory-border)] bg-[var(--factory-brand-surface)] text-[11px] font-semibold text-[var(--factory-brand-dark)]"
              title={user?.email ?? "Usuário"}
            >
              {initials}
            </span>
            {expanded ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[var(--factory-text-primary)]">
                  {user?.email?.split("@")[0] ?? "Usuário"}
                </p>
                <p className="truncate text-[10px] text-[var(--factory-text-muted)]">
                  {roleLabel}
                </p>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={toggleSidebar}
            className="dc-sidebar-nav-item w-full"
            aria-label={expanded ? "Recolher menu" : "Expandir menu"}
            aria-expanded={expanded}
            title={expanded ? "Recolher menu" : "Expandir menu"}
          >
            {expanded ? (
              <>
                <PanelLeftClose className="size-[18px] shrink-0" strokeWidth={1.75} />
                <span>Recolher</span>
              </>
            ) : (
              <PanelLeftOpen className="size-[18px] shrink-0" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <header className="dc-topbar shrink-0">
          <div className="relative z-[1] flex min-w-0 items-center gap-2.5">
            {!expanded ? (
              <button
                type="button"
                onClick={toggleSidebar}
                className="flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] text-[var(--factory-text-secondary)] transition-colors duration-150 hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)] min-[860px]:hidden"
                aria-label="Expandir menu"
                title="Expandir menu"
              >
                <ChevronRight className="size-4" strokeWidth={2} />
              </button>
            ) : null}
            <div className="min-w-0 leading-tight">
              <p className="dc-topbar-title truncate">{pageTitle}</p>
              <p className="dc-topbar-subtitle truncate">
                {headerSubtitle}
              </p>
            </div>
          </div>

          <div className="relative z-[1] flex shrink-0 items-center justify-end gap-2 sm:gap-3">
            <FactorySyncStamp />
            <FactoryLiveIndicator />
            {canManageRoles ? (
              <label className="flex items-center gap-1.5">
                <span className="hidden text-xs text-[var(--factory-text-muted)] md:inline">
                  Papel
                </span>
                <select
                  value={role}
                  onChange={(e) =>
                    void setRole(e.target.value as typeof role)
                  }
                  className="h-8 max-w-[8.5rem] rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2 text-xs font-medium text-[var(--factory-text-primary)] outline-none focus:border-[var(--factory-brand)] sm:max-w-[9.5rem]"
                  title="Altera factory_users (só ADMIN)"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <span className="rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--factory-text-primary)]">
                {roleLabel}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--factory-border)] bg-[var(--factory-surface)] px-2.5 text-[11px] font-semibold text-[var(--factory-text-secondary)] transition-colors duration-150 hover:bg-[var(--factory-neutral-bg)] hover:text-[var(--factory-text-primary)]"
              title="Sair"
            >
              <LogOut className="size-3.5" strokeWidth={1.75} aria-hidden />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6 sm:py-5 lg:px-8 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export function CockpitShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate label="DC Pães · Cockpit">
      <FactoryRoleProvider>
        <AuditGuard />
        <CockpitPageTitleProvider>
          <DemoMenuSpotlightProvider>
            <CockpitShellInner>{children}</CockpitShellInner>
          </DemoMenuSpotlightProvider>
        </CockpitPageTitleProvider>
      </FactoryRoleProvider>
    </AuthGate>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AccessDeniedNote } from "@/components/access/AccessDeniedNote";
import { CockpitPageHeader } from "@/components/shared/CockpitUi";
import { Alert, Button, EmptyState, Input, Select, StatTile } from "@/components/ui";
import { useFactoryRole } from "@/hooks/useFactoryRole";
import { getFirestoreDb, isFirebaseConfigured } from "@/lib/firebase/client";
import { formatDateTimeBr } from "@/lib/format/date";
import { loadAuditEntries } from "@/services/audit.service";
import type { AuditAction, AuditEntry } from "@/types/audit";

const ACTION_LABELS: Record<AuditAction, string> = {
  SESSION_START: "Abriu o sistema",
  PAGE_VIEW: "Abriu tela",
  TAB_HIDDEN: "Trocou de aba/janela",
  PRINT_KEY: "Tecla PrintScreen",
  PRINT_ATTEMPT: "Tentou imprimir (bloqueado)",
  SAVE_ATTEMPT: "Tentou salvar página (bloqueado)",
  COPY_ATTEMPT: "Tentou copiar (bloqueado)",
  CONTEXT_MENU: "Clique direito (bloqueado)",
};

/** Ações que merecem atenção (possível vazamento). */
const SENSITIVE: ReadonlyArray<AuditAction> = [
  "PRINT_KEY",
  "PRINT_ATTEMPT",
  "SAVE_ATTEMPT",
  "COPY_ATTEMPT",
];

export function AuditLogClient() {
  const { can } = useFactoryRole();
  const canView = can("manageUsers");
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userFilter, setUserFilter] = useState<string>("");
  const [actionFilter, setActionFilter] = useState<AuditAction | "">("");
  const [onlySensitive, setOnlySensitive] = useState<boolean>(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!isFirebaseConfigured()) throw new Error("Firebase não configurado.");
      setEntries(await loadAuditEntries(getFirestoreDb()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao carregar auditoria");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canView) void load();
    else setLoading(false);
  }, [canView, load]);

  const visible = useMemo(() => {
    const q = userFilter.trim().toLowerCase();
    return entries.filter((e) => {
      if (q && !(e.userEmail ?? "").toLowerCase().includes(q)) return false;
      if (actionFilter && e.action !== actionFilter) return false;
      if (onlySensitive && !SENSITIVE.includes(e.action)) return false;
      return true;
    });
  }, [entries, userFilter, actionFilter, onlySensitive]);

  const stats = useMemo(() => {
    const users = new Set(entries.map((e) => e.userEmail ?? e.userId));
    return {
      users: users.size,
      sessions: entries.filter((e) => e.action === "SESSION_START").length,
      sensitive: entries.filter((e) => SENSITIVE.includes(e.action)).length,
    };
  }, [entries]);

  if (!canView) {
    return (
      <div className="space-y-6">
        <CockpitPageHeader eyebrow="Acesso" title="Auditoria de acesso" />
        <AccessDeniedNote action="ver a auditoria" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CockpitPageHeader
        eyebrow="Acesso"
        title="Auditoria de acesso"
        description="Quem abriu o sistema, quais telas visitou e tentativas de copiar ou imprimir. Últimos 500 eventos."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              Atualizar
            </Button>
            <Link href="/app/settings" className="dc-btn-secondary h-9 px-3 text-xs">
              ← Configurações
            </Link>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Usuários" value={stats.users} />
        <StatTile label="Sessões" value={stats.sessions} />
        <StatTile
          label="Eventos sensíveis"
          value={stats.sensitive}
          tone={stats.sensitive > 0 ? "warning" : "ink"}
          detail="Print, salvar, copiar"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          className="w-auto min-w-[14rem] flex-1"
          placeholder="Filtrar por e-mail"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
        />
        <Select
          className="w-auto min-w-[12rem]"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as AuditAction | "")}
          aria-label="Filtrar ação"
        >
          <option value="">Todas as ações</option>
          {(Object.keys(ACTION_LABELS) as AuditAction[]).map((a) => (
            <option key={a} value={a}>
              {ACTION_LABELS[a]}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-[var(--ink-2)]">
          <input
            type="checkbox"
            checked={onlySensitive}
            onChange={(e) => setOnlySensitive(e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Só eventos sensíveis
        </label>
      </div>

      {error ? <Alert tone="critical">{error}</Alert> : null}

      {loading ? (
        <p className="text-sm text-[var(--ink-2)]">Carregando…</p>
      ) : visible.length === 0 ? (
        <EmptyState title="Nenhum evento" detail="Ajuste os filtros ou aguarde novos acessos." />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                <th className="px-4 py-2.5 font-medium">Quando</th>
                <th className="px-4 py-2.5 font-medium">Usuário</th>
                <th className="px-4 py-2.5 font-medium">Ação</th>
                <th className="px-4 py-2.5 font-medium">Tela</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((e) => (
                <tr key={e.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs tabular-nums text-[var(--ink-2)]">
                    {formatDateTimeBr(e.at)}
                  </td>
                  <td className="px-4 py-2 text-[var(--ink)]">{e.userEmail ?? e.userId}</td>
                  <td
                    className={`px-4 py-2 ${
                      SENSITIVE.includes(e.action)
                        ? "font-semibold text-[var(--warning)]"
                        : "text-[var(--ink-2)]"
                    }`}
                  >
                    {ACTION_LABELS[e.action]}
                    {e.detail ? ` · ${e.detail}` : ""}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-[var(--muted)]">{e.path}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

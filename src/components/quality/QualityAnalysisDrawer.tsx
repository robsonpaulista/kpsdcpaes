"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { OrderBadge } from "@/components/pcp/ProductionOrderStatus";
import { stepTypeLabel } from "@/domain/production/process-route";
import { getStation } from "@/domain/production/stations";
import type { useQualityBoard } from "@/hooks/useQualityBoard";
import { getFirestoreDb } from "@/lib/firebase/client";
import { formatDateTimeBr } from "@/lib/format/date";
import { getLotByCode } from "@/repositories/lots.repository";
import { listEventsByLot } from "@/repositories/execution.repository";
import type {
  ProductionEvent,
  ProductionLot,
  StepType,
} from "@/types/production";
import type { QualityIncident } from "@/types/quality";
import {
  DrawerError,
  DrawerFacts,
  DrawerField,
  DrawerIdentity,
  DrawerNotice,
  DrawerSection,
  DrawerTimeline,
  LotStateBadge,
  QualityBlockControl,
} from "./QualityDrawerParts";
import { QualityDrawerFrame } from "./QualityDrawerFrame";
import { incidentStatusBadge } from "./QualityTables";
import { shortId, type DrawerTarget } from "./quality-model";

type Board = ReturnType<typeof useQualityBoard>;

export type DrawerCallbacks = {
  onClose: () => void;
  /** Ação concluída: o painel fecha e a tela mostra o feedback. */
  onDone: (message: string, freshId?: string) => void;
  onOpen: (target: DrawerTarget) => void;
};

type DrawerProps = DrawerCallbacks & {
  board: Board;
  canManage: boolean;
  canViewPcp: boolean;
};

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Não foi possível concluir a operação.";
}

function stationText(stationId?: string, stepType?: string): string {
  const station = stationId ? getStation(stationId) : undefined;
  if (station) return station.label;
  return stepType ? stepTypeLabel(stepType as StepType) : "—";
}

/* ------------------------------------------------------------------ */
/* Rodapé                                                              */
/* ------------------------------------------------------------------ */

function DrawerFooter({
  formId,
  submitLabel,
  busyLabel,
  disabled,
  busy,
  onCancel,
  cancelLabel = "Cancelar",
}: {
  formId?: string;
  submitLabel?: string;
  busyLabel?: string;
  disabled?: boolean;
  busy?: boolean;
  onCancel: () => void;
  cancelLabel?: string;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onCancel}
        className="h-10 rounded-[var(--radius-control)] border border-[var(--factory-border)] px-4 text-sm font-semibold text-[var(--factory-text-secondary)] transition-colors hover:border-[var(--factory-brand)] hover:text-[var(--factory-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
      >
        {cancelLabel}
      </button>
      {formId && submitLabel ? (
        <button
          type="submit"
          form={formId}
          disabled={disabled || busy}
          className="h-10 rounded-[var(--radius-control)] bg-[var(--factory-text-primary)] px-5 text-sm font-semibold text-[var(--factory-surface)] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {busy ? (busyLabel ?? "Salvando...") : submitLabel}
        </button>
      ) : null}
    </div>
  );
}

function UnavailableDrawer({
  title,
  message,
  onClose,
}: {
  title: string;
  message: string;
  onClose: () => void;
}) {
  return (
    <QualityDrawerFrame
      title={title}
      dirty={false}
      onClose={onClose}
      footer={<DrawerFooter onCancel={onClose} cancelLabel="Fechar" />}
    >
      <DrawerNotice tone="info">{message}</DrawerNotice>
    </QualityDrawerFrame>
  );
}

function ReadOnlyNotice() {
  return (
    <DrawerNotice tone="info">
      Seu perfil permite apenas consultar. Registrar, resolver e liberar lotes exige
      permissão de gestão da qualidade.
    </DrawerNotice>
  );
}

/* ------------------------------------------------------------------ */
/* Hooks locais                                                        */
/* ------------------------------------------------------------------ */

/** Linha do tempo carregada sob demanda — só quando o painel abre. */
function useLotEvents(lotId: string) {
  const [state, setState] = useState<{
    lotId: string;
    events: ProductionEvent[] | null;
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    listEventsByLot(getFirestoreDb(), lotId)
      .then((events) => {
        if (!cancelled) setState({ lotId, events, failed: false });
      })
      .catch(() => {
        if (!cancelled) setState({ lotId, events: null, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [lotId]);

  const current = state?.lotId === lotId ? state : null;
  return {
    events: current?.events ?? null,
    loading: current === null,
    failed: current?.failed ?? false,
  };
}

/* ------------------------------------------------------------------ */
/* Apontamento aguardando análise                                      */
/* ------------------------------------------------------------------ */

function SignalDrawer({
  stepRunId,
  board,
  canManage,
  canViewPcp,
  onClose,
  onDone,
  onOpen,
}: DrawerProps & { stepRunId: string }) {
  const formId = useId();
  const signal = board.signals.find((s) => s.stepRunId === stepRunId);
  const [description, setDescription] = useState("");
  const [block, setBlock] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!signal) {
    return (
      <UnavailableDrawer
        title="Análise de avaria"
        message="Este apontamento não está mais disponível. Ele pode já ter sido tratado por outra pessoa."
        onClose={onClose}
      />
    );
  }

  const lotBlocked = board.blockedLots.some((l) => l.id === signal.lotId);
  const product = board.productsById[signal.productId];
  const dirty = description.trim() !== "" || block;
  const alreadyTreated = signal.hasIncident;
  const canSubmit = canManage && !alreadyTreated && description.trim() !== "";

  async function submit() {
    if (!signal || !canSubmit) return;
    setError(null);
    try {
      const res = await board.createIncident({
        lotCodeOrId: signal.lotCode,
        description,
        blockLot: block && !lotBlocked,
        relatedStepRunId: signal.stepRunId,
        lossQuantity: signal.lossQuantity,
        lossReason: signal.lossReason,
        stepType: signal.stepType as StepType,
        stationId: signal.stationId,
      });
      onDone(
        res.lotBlocked
          ? "Ocorrência registrada e lote bloqueado."
          : "Ocorrência registrada.",
        res.incident.id,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <QualityDrawerFrame
      title="Análise de avaria"
      subtitle={`Apontamento ${shortId(signal.stepRunId)}`}
      dirty={dirty}
      onClose={onClose}
      footer={
        <DrawerFooter
          formId={canManage && !alreadyTreated ? formId : undefined}
          submitLabel="Registrar ocorrência"
          busyLabel="Registrando..."
          disabled={!canSubmit}
          busy={board.busy}
          onCancel={onClose}
        />
      }
    >
      <DrawerIdentity
        imageUrl={product?.imageUrl}
        productName={product?.name ?? signal.productId}
        lotCode={signal.lotCode}
        lotId={signal.lotId}
        orderNumber={board.orderNumbers[signal.productionOrderId]}
        orderId={signal.productionOrderId}
        canViewPcp={canViewPcp}
        badge={<LotStateBadge blocked={lotBlocked} />}
      />
      <DrawerFacts
        items={[
          { label: "Estação", value: stationText(signal.stationId, signal.stepType) },
          {
            label: "Quantidade perdida",
            value: `${signal.lossQuantity.toLocaleString("pt-BR")} un.`,
          },
          { label: "Motivo informado", value: signal.lossReason ?? "Não informado" },
          { label: "Data e horário", value: formatDateTimeBr(signal.finishedAt) },
        ]}
      />

      {alreadyTreated ? (
        <div className="mt-6">
          <DrawerNotice tone="info">
            Este apontamento já possui ocorrência registrada.
            {signal.incidentId ? (
              <>
                {" "}
                <button
                  type="button"
                  className="font-semibold text-[var(--factory-brand-dark)] underline underline-offset-2"
                  onClick={() => onOpen({ kind: "incident", incidentId: signal.incidentId! })}
                >
                  Abrir ocorrência
                </button>
              </>
            ) : null}
          </DrawerNotice>
        </div>
      ) : !canManage ? (
        <div className="mt-6">
          <ReadOnlyNotice />
        </div>
      ) : (
        <form
          id={formId}
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {error ? <DrawerError message={error} /> : null}
          <DrawerField
            id={`${formId}-desc`}
            label="Descrição da ocorrência"
            required
            value={description}
            onChange={setDescription}
            disabled={board.busy}
            placeholder="Descreva o que foi observado na avaria"
            hint="Obrigatória. Registra a ocorrência vinculada a este apontamento."
          />
          <QualityBlockControl
            checked={block}
            onChange={setBlock}
            disabled={board.busy}
            lotAlreadyBlocked={lotBlocked}
          />
        </form>
      )}
    </QualityDrawerFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Nova ocorrência manual                                              */
/* ------------------------------------------------------------------ */

function ManualDrawer({
  prefillLot,
  board,
  canManage,
  canViewPcp,
  onClose,
  onDone,
}: DrawerProps & { prefillLot?: string }) {
  const formId = useId();
  const [lotRef, setLotRef] = useState(prefillLot ?? "");
  const [description, setDescription] = useState("");
  const [block, setBlock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lookup, setLookup] = useState<{
    code: string;
    lot: ProductionLot | null;
  } | null>(null);

  const code = lotRef.trim().toUpperCase();

  useEffect(() => {
    if (code.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      getLotByCode(getFirestoreDb(), code)
        .then((lot) => {
          if (!cancelled) setLookup({ code, lot });
        })
        .catch(() => {
          if (!cancelled) setLookup({ code, lot: null });
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [code]);

  const result = lookup?.code === code ? lookup : null;
  const lot = result?.lot ?? null;
  const searching = code.length >= 2 && result === null;
  const notFound = result !== null && lot === null;
  const lotBlocked = lot?.status === "BLOCKED";
  const dirty = lotRef.trim() !== (prefillLot ?? "") || description.trim() !== "" || block;
  const canSubmit = canManage && lot !== null && description.trim() !== "";
  const product = lot ? board.productsById[lot.productId] : undefined;

  async function submit() {
    if (!lot || !canSubmit) return;
    setError(null);
    try {
      const res = await board.createIncident({
        lotCodeOrId: lot.lotCode,
        description,
        blockLot: block && !lotBlocked,
      });
      onDone(
        res.lotBlocked
          ? "Ocorrência registrada e lote bloqueado."
          : "Ocorrência registrada.",
        res.incident.id,
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <QualityDrawerFrame
      title="Nova ocorrência"
      subtitle="Registro manual de qualidade"
      dirty={dirty}
      onClose={onClose}
      footer={
        <DrawerFooter
          formId={canManage ? formId : undefined}
          submitLabel="Registrar ocorrência"
          busyLabel="Registrando..."
          disabled={!canSubmit}
          busy={board.busy}
          onCancel={onClose}
        />
      }
    >
      {!canManage ? (
        <ReadOnlyNotice />
      ) : (
        <form
          id={formId}
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {error ? <DrawerError message={error} /> : null}
          <div>
            <label
              htmlFor={`${formId}-lot`}
              className="mb-1.5 block text-[13px] font-semibold text-[var(--factory-text-primary)]"
            >
              Código do lote <span className="text-[var(--factory-danger)]" aria-hidden>*</span>
            </label>
            <input
              id={`${formId}-lot`}
              autoFocus={!prefillLot}
              value={lotRef}
              onChange={(e) => setLotRef(e.target.value.toUpperCase())}
              disabled={board.busy}
              required
              autoComplete="off"
              placeholder="Ex.: 20260504-001"
              aria-describedby={`${formId}-lot-hint`}
              className="h-10 w-full rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-sm text-[var(--ink)] outline-none transition-[border-color,box-shadow] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--ring)] disabled:opacity-50"
            />
            <p
              id={`${formId}-lot-hint`}
              className={`mt-1.5 text-[12px] ${
                notFound
                  ? "font-semibold text-[var(--factory-danger)]"
                  : "text-[var(--factory-text-muted)]"
              }`}
              aria-live="polite"
            >
              {searching
                ? "Procurando lote..."
                : notFound
                  ? "Lote não encontrado. Confira o código."
                  : lot
                    ? "Lote encontrado."
                    : "Informe o código do lote para continuar."}
            </p>
          </div>

          {lot ? (
            <DrawerIdentity
              imageUrl={product?.imageUrl}
              productName={product?.name ?? lot.productId}
              lotCode={lot.lotCode}
              lotId={lot.id}
              orderNumber={board.orderNumbers[lot.productionOrderId]}
              orderId={lot.productionOrderId}
              canViewPcp={canViewPcp}
              badge={<LotStateBadge blocked={lotBlocked} />}
            />
          ) : null}

          <DrawerField
            id={`${formId}-desc`}
            label="Descrição da ocorrência"
            required
            value={description}
            onChange={setDescription}
            disabled={board.busy}
            placeholder="Descreva o que foi observado"
          />
          <QualityBlockControl
            checked={block}
            onChange={setBlock}
            disabled={board.busy || lot === null}
            lotAlreadyBlocked={lotBlocked}
          />
        </form>
      )}
    </QualityDrawerFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Ocorrência existente                                                */
/* ------------------------------------------------------------------ */

function IncidentFacts({ incident }: { incident: QualityIncident }) {
  const items: Array<{ label: string; value: ReactNode }> = [
    { label: "Estação / etapa", value: stationText(incident.stationId, incident.stepType) },
    { label: "Registro", value: formatDateTimeBr(incident.createdAt) },
  ];
  if (incident.lossQuantity != null) {
    items.push({
      label: "Quantidade perdida",
      value: `${incident.lossQuantity.toLocaleString("pt-BR")} un.`,
    });
  }
  if (incident.lossReason) {
    items.push({ label: "Motivo informado", value: incident.lossReason });
  }
  if (incident.resolvedAt) {
    items.push({ label: "Resolvida em", value: formatDateTimeBr(incident.resolvedAt) });
  }
  return <DrawerFacts items={items} />;
}

function IncidentDrawer({
  incidentId,
  board,
  canManage,
  canViewPcp,
  onClose,
  onDone,
}: DrawerProps & { incidentId: string }) {
  const formId = useId();
  const incident = board.incidents.find((i) => i.id === incidentId);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const timeline = useLotEvents(incident?.lotId ?? "");

  if (!incident) {
    return (
      <UnavailableDrawer
        title="Ocorrência"
        message="Esta ocorrência não está mais disponível."
        onClose={onClose}
      />
    );
  }

  const lotBlocked = board.blockedLots.some((l) => l.id === incident.lotId);
  const product = board.productsById[incident.productId];
  const open = incident.status === "OPEN";
  // Ocorrência que bloqueou o lote só fecha com a liberação do lote (regra existente).
  const needsRelease = open && incident.blocksLot && lotBlocked;
  const canAct = canManage && open;
  const dirty = note.trim() !== "";

  async function submit() {
    if (!incident || !canAct || note.trim() === "") return;
    setError(null);
    try {
      if (needsRelease) {
        await board.releaseLot(incident.lotId, note);
        onDone("Lote liberado.");
      } else {
        await board.resolveIncident(incident.id, note);
        onDone("Ocorrência resolvida.");
      }
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <QualityDrawerFrame
      title="Ocorrência de qualidade"
      subtitle={`Ocorrência ${shortId(incident.id)}`}
      dirty={dirty}
      onClose={onClose}
      footer={
        <DrawerFooter
          formId={canAct ? formId : undefined}
          submitLabel={needsRelease ? "Liberar lote" : "Resolver ocorrência"}
          busyLabel={needsRelease ? "Liberando..." : "Resolvendo..."}
          disabled={note.trim() === ""}
          busy={board.busy}
          onCancel={onClose}
          cancelLabel={canAct ? "Cancelar" : "Fechar"}
        />
      }
    >
      <DrawerIdentity
        imageUrl={product?.imageUrl}
        productName={product?.name ?? incident.productId}
        lotCode={incident.lotCode}
        lotId={incident.lotId}
        orderNumber={board.orderNumbers[incident.productionOrderId]}
        orderId={incident.productionOrderId}
        canViewPcp={canViewPcp}
        badge={incidentStatusBadge(incident)}
      />
      <IncidentFacts incident={incident} />

      <DrawerSection title="Descrição">
        <p className="whitespace-pre-wrap text-[14px] text-[var(--factory-text-primary)]">
          {incident.description}
        </p>
      </DrawerSection>

      {lotBlocked ? (
        <DrawerSection title="Situação do lote">
          <QualityBlockControl
            checked
            onChange={() => undefined}
            disabled
            lotAlreadyBlocked
          />
        </DrawerSection>
      ) : null}

      {incident.status === "RESOLVED" ? (
        <DrawerSection title="Resolução">
          <p className="whitespace-pre-wrap text-[14px] text-[var(--factory-text-primary)]">
            {incident.resolutionNote ?? "—"}
          </p>
        </DrawerSection>
      ) : !canManage ? (
        <div className="mt-6">
          <ReadOnlyNotice />
        </div>
      ) : (
        <form
          id={formId}
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {error ? <DrawerError message={error} /> : null}
          <DrawerField
            id={`${formId}-note`}
            label={needsRelease ? "Motivo da liberação" : "Solução aplicada"}
            required
            value={note}
            onChange={setNote}
            disabled={board.busy}
            placeholder={
              needsRelease
                ? "Explique por que o lote pode ser liberado"
                : "Descreva o que foi resolvido"
            }
            hint={
              needsRelease
                ? "Liberar o lote também resolve as ocorrências que o bloqueavam."
                : undefined
            }
          />
        </form>
      )}

      <DrawerSection title="Histórico do lote">
        <DrawerTimeline
          events={timeline.events}
          loading={timeline.loading}
          error={timeline.failed ? "erro" : null}
        />
      </DrawerSection>
    </QualityDrawerFrame>
  );
}

/* ------------------------------------------------------------------ */
/* Lote bloqueado                                                      */
/* ------------------------------------------------------------------ */

function LotDrawer({
  lotId,
  board,
  canManage,
  canViewPcp,
  onClose,
  onDone,
  onOpen,
}: DrawerProps & { lotId: string }) {
  const formId = useId();
  const lot = board.blockedLots.find((l) => l.id === lotId);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const timeline = useLotEvents(lotId);

  if (!lot) {
    return (
      <UnavailableDrawer
        title="Lote bloqueado"
        message="Este lote não está mais bloqueado. Ele pode já ter sido liberado."
        onClose={onClose}
      />
    );
  }

  const related = board.incidents.filter((i) => i.lotId === lot.id);
  const blocking =
    related.find((i) => i.status === "OPEN" && i.blocksLot) ??
    related.find((i) => i.blocksLot);
  const product = board.productsById[lot.productId];
  const dirty = note.trim() !== "";

  async function submit() {
    if (!lot || !canManage || note.trim() === "") return;
    setError(null);
    try {
      await board.releaseLot(lot.id, note);
      onDone("Lote liberado.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <QualityDrawerFrame
      title="Lote bloqueado"
      subtitle={`Lote ${lot.lotCode}`}
      dirty={dirty}
      onClose={onClose}
      footer={
        <DrawerFooter
          formId={canManage ? formId : undefined}
          submitLabel="Liberar lote"
          busyLabel="Liberando..."
          disabled={note.trim() === ""}
          busy={board.busy}
          onCancel={onClose}
          cancelLabel={canManage ? "Cancelar" : "Fechar"}
        />
      }
    >
      <DrawerIdentity
        imageUrl={product?.imageUrl}
        productName={product?.name ?? lot.productId}
        lotCode={lot.lotCode}
        lotId={lot.id}
        orderNumber={board.orderNumbers[lot.productionOrderId]}
        orderId={lot.productionOrderId}
        canViewPcp={canViewPcp}
        badge={<LotStateBadge blocked />}
      />
      <DrawerFacts
        items={[
          {
            label: "Etapa atual",
            value: lot.currentStep ? stepTypeLabel(lot.currentStep) : "—",
          },
          {
            label: "Bloqueado em",
            value: formatDateTimeBr(blocking?.createdAt ?? lot.updatedAt),
          },
          {
            label: "Motivo do bloqueio",
            value: blocking?.description ?? "Motivo não registrado",
          },
        ]}
      />

      <DrawerSection title="Ocorrências do lote">
        {related.length === 0 ? (
          <p className="text-[13px] text-[var(--factory-text-muted)]">
            Nenhuma ocorrência vinculada a este lote.
          </p>
        ) : (
          <ul className="space-y-2">
            {related.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => onOpen({ kind: "incident", incidentId: i.id })}
                  className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-[var(--factory-border)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--factory-brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--factory-brand)]"
                >
                  <span className="min-w-0">
                    <span className="block font-mono text-[12px] font-semibold text-[var(--factory-text-primary)]">
                      {shortId(i.id)}
                    </span>
                    <span className="line-clamp-1 text-[13px] text-[var(--factory-text-secondary)]">
                      {i.description}
                    </span>
                  </span>
                  <OrderBadge
                    tone={i.status === "RESOLVED" ? "success" : i.blocksLot ? "danger" : "warning"}
                    label={i.status === "RESOLVED" ? "Resolvida" : "Aberta"}
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DrawerSection>

      {canManage ? (
        <form
          id={formId}
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {error ? <DrawerError message={error} /> : null}
          <DrawerField
            id={`${formId}-note`}
            label="Motivo da liberação"
            required
            value={note}
            onChange={setNote}
            disabled={board.busy}
            placeholder="Explique por que o lote pode ser liberado"
            hint="Liberar o lote também resolve as ocorrências que o bloqueavam."
          />
        </form>
      ) : (
        <div className="mt-6">
          <ReadOnlyNotice />
        </div>
      )}

      <DrawerSection title="Histórico do lote">
        <DrawerTimeline
          events={timeline.events}
          loading={timeline.loading}
          error={timeline.failed ? "erro" : null}
        />
      </DrawerSection>
    </QualityDrawerFrame>
  );
}

/* ------------------------------------------------------------------ */

export function QualityAnalysisDrawer({
  target,
  ...rest
}: DrawerProps & { target: DrawerTarget }) {
  switch (target.kind) {
    case "signal":
      // `key` reinicia o formulário ao trocar de alvo.
      return <SignalDrawer key={target.stepRunId} stepRunId={target.stepRunId} {...rest} />;
    case "manual":
      return <ManualDrawer key="manual" prefillLot={target.prefillLot} {...rest} />;
    case "incident":
      return <IncidentDrawer key={target.incidentId} incidentId={target.incidentId} {...rest} />;
    case "lot":
      return <LotDrawer key={target.lotId} lotId={target.lotId} {...rest} />;
  }
}

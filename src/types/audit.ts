/**
 * Eventos de auditoria de acesso (factory_audit_logs).
 * - SESSION_START: abriu o sistema (nova sessão no navegador)
 * - PAGE_VIEW: navegou para uma tela
 * - TAB_HIDDEN: trocou de aba/janela ou minimizou
 * - PRINT_KEY: tecla PrintScreen pressionada
 * - PRINT_ATTEMPT / SAVE_ATTEMPT: tentou Ctrl/Cmd+P ou Ctrl/Cmd+S (bloqueado)
 * - COPY_ATTEMPT: tentou copiar/recortar conteúdo (bloqueado fora de campos)
 * - CONTEXT_MENU: abriu menu de contexto (bloqueado)
 */
export type AuditAction =
  | "SESSION_START"
  | "PAGE_VIEW"
  | "TAB_HIDDEN"
  | "PRINT_KEY"
  | "PRINT_ATTEMPT"
  | "SAVE_ATTEMPT"
  | "COPY_ATTEMPT"
  | "CONTEXT_MENU";

export interface AuditEntry {
  id: string;
  userId: string;
  userEmail: string | null;
  action: AuditAction;
  path: string;
  detail?: string;
  userAgent?: string;
  /** ISO do momento do evento. */
  at: string;
}

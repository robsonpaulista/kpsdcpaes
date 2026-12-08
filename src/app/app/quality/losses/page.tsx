import { redirect } from "next/navigation";

/** Compatibilidade: a fila de perdas agora é "Fila de análises" na Central. */
export default function QualityLossesPage() {
  redirect("/app/quality?fila=analise");
}

import { redirect } from "next/navigation";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Compatibilidade: ocorrências agora vivem na Central. Links antigos com
 * `lot` / `stepRun` abrem o painel de registro já preenchido.
 */
export default async function QualityIncidentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const next = new URLSearchParams({ fila: "ocorrencias" });
  const lot = first(params.lot);
  const stepRun = first(params.stepRun);
  if (stepRun) next.set("stepRun", stepRun);
  else if (lot) next.set("lote", lot);
  redirect(`/app/quality?${next.toString()}`);
}

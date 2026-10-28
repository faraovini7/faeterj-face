import { AcompanhamentoPainel } from "@/components/acompanhamento-painel";

export default async function AcompanhamentoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const bruto = params.aluno;
  const aluno = typeof bruto === "string" ? bruto : null;
  return <AcompanhamentoPainel alunoInicial={aluno} />;
}

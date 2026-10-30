import { Suspense } from "react";
import { AcompanhamentoPainel } from "@/components/acompanhamento-painel";

export default function AcompanhamentoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-[#3e5a73]">Carregando o acompanhamento…</p>}>
      <AcompanhamentoComAluno searchParams={searchParams} />
    </Suspense>
  );
}

async function AcompanhamentoComAluno({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const bruto = params.aluno;
  const aluno = typeof bruto === "string" ? bruto : null;
  return <AcompanhamentoPainel alunoInicial={aluno} />;
}

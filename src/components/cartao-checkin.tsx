import { Badge } from "@/components/ui/badge"
import { MODULOS } from "@/lib/grade"
import { idadePorExtenso } from "@/lib/idade"
import type { AlunoPublico, ResultadoGrade } from "@/lib/tipos"

export type CartaoDados = {
  aluno: Pick<AlunoPublico, "nome" | "matricula" | "periodo" | "foto"> & {
    idade: number
    idadeTexto?: string
    modulo?: string
  }
  grade: ResultadoGrade
  mensagem: string
  biometria: string
  horaEntrada?: string
}

export function CartaoCheckin({ dados, exemplo = false }: { dados: CartaoDados; exemplo?: boolean }) {
  const atraso = dados.grade.situacao === "atraso"
  const idade = dados.aluno.idadeTexto ?? idadePorExtenso(dados.aluno.idade)
  const modulo = dados.aluno.modulo ?? MODULOS[dados.aluno.periodo]
  const aula = dados.grade.aula
  const horario = aula
    ? dados.horaEntrada
      ? `${dados.horaEntrada} · aula ${aula.inicio}–${aula.fim}`
      : `${aula.inicio}–${aula.fim}`
    : "Sem aula neste horário"
  const professor = aula?.professor ?? (aula ? "Sem professor definido" : "Sem aula neste horário")

  return (
    <article
      data-testid="cartao-checkin"
      className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#d3e2f0]"
    >
      <div className={atraso ? "bg-[#01304f] px-5 py-4 text-white" : "bg-[#026bbf] px-5 py-4 text-white"}>
        <p className="text-xs font-semibold tracking-[0.14em] uppercase">
          {exemplo ? "Exemplo de cartão" : "Biometria confirmada"}
        </p>
        <h2 data-testid="nome-aluno" className="mt-1 text-2xl font-semibold">
          {dados.aluno.nome}
        </h2>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-[96px_1fr]">
        {dados.aluno.foto ? (
          <img
            src={dados.aluno.foto}
            alt=""
            className="h-24 w-24 rounded-xl object-cover ring-2 ring-[#d3e2f0]"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-[#e7f1fa] text-2xl font-semibold text-[#026bbf]">
            {dados.aluno.nome.slice(0, 1)}
          </div>
        )}
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-[#3e5a73]">Matrícula</dt>
            <dd className="font-semibold">{dados.aluno.matricula}</dd>
          </div>
          <div>
            <dt className="text-[#3e5a73]">Idade</dt>
            <dd data-testid="idade-aluno" className="font-semibold">
              {idade}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-[#3e5a73]">Turma</dt>
            <dd data-testid="turma-checkin" className="font-semibold">
              {dados.aluno.periodo}º período · {modulo}
            </dd>
          </div>
        </dl>
      </div>
      <dl className="mx-5 mb-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f1f5f9] p-4 text-sm">
        <div className="col-span-2">
          <dt className="text-[#3e5a73]">Matéria</dt>
          <dd data-testid="aula-checkin" className="text-lg font-semibold">
            {dados.grade.aula?.disciplina ?? "Sem aula neste horário"}
          </dd>
        </div>
        <div>
          <dt className="text-[#3e5a73]">Horário</dt>
          <dd data-testid="horario-checkin" className="font-semibold">
            {horario}
          </dd>
        </div>
        <div>
          <dt className="text-[#3e5a73]">Sala</dt>
          <dd data-testid="sala-checkin" className="font-semibold">
            {dados.grade.aula?.sala ?? "Sem aula neste horário"}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[#3e5a73]">Professor</dt>
          <dd data-testid="docente-checkin" className="font-semibold text-[#01304f]">
            {professor}
          </dd>
        </div>
      </dl>
      <div
        data-testid={atraso ? "aviso-atraso" : "aviso-checkin"}
        role="status"
        className={
          atraso
            ? "mx-5 mb-5 rounded-xl border border-[#01304f] bg-[#01304f] px-4 py-3 text-white"
            : "mx-5 mb-5 rounded-xl border border-[#c5d7e8] bg-white px-4 py-3 text-[#01304f]"
        }
      >
        {atraso ? <Badge className="mb-2 bg-white text-[#01304f]">Atraso</Badge> : null}
        <p className="text-sm leading-6 font-medium">{dados.mensagem}</p>
        <p className="mt-1 text-xs text-current/80">{dados.biometria}</p>
      </div>
    </article>
  )
}

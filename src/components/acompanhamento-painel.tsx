"use client"

import { useEffect, useState, type FormEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { api } from "@/lib/api"
import type { RespostaAcompanhamento, MateriaVisao } from "@/lib/acompanhamento"
import type { DiaCalendario, FrequenciaDia } from "@/lib/calendario"
import type { FrequenciaVisao } from "@/lib/desempenho"
import { formatarData, rotuloDia } from "@/lib/tempo"
import { cn } from "@/lib/utils"

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]

function tomFrequencia(situacao: FrequenciaVisao["situacao"]) {
  if (situacao === "ok") return "bg-[#dcfce7] text-[#14532d] ring-[#16a34a]"
  if (situacao === "abaixo") return "bg-[#fef3c7] text-[#92400e] ring-[#d97706]"
  if (situacao === "irrecuperavel") return "bg-[#fee2e2] text-[#7f1d1d] ring-[#dc2626]"
  return "bg-white text-[#01304f] ring-[#d3e2f0]"
}

function fundoDia(dia: DiaCalendario) {
  const tevePresenca = dia.aulas.some((aula) => aula.situacao === "presente")
  if (dia.frequencia === "presente") return "bg-[#bbf7d0] text-[#14532d] ring-1 ring-[#16a34a]"
  if (dia.frequencia === "ausente") return "bg-[#fecaca] text-[#7f1d1d] ring-1 ring-[#dc2626]"
  if (dia.frequencia === "parcial" && tevePresenca) {
    return "bg-[linear-gradient(135deg,#bbf7d0_50%,#fecaca_50%)] text-[#01304f] ring-1 ring-[#b45309]"
  }
  if (dia.frequencia === "parcial") return "bg-[linear-gradient(135deg,#fecaca_52%,#ffffff_52%)] text-[#7f1d1d] ring-1 ring-[#dc2626]"
  if (dia.frequencia === "pendente") return "bg-white text-[#01304f] ring-1 ring-[#026bbf]"
  if (dia.feriado) return "bg-[#e7eef5] text-[#01304f] ring-1 ring-[#d3e2f0]"
  return "bg-white text-[#01304f] ring-1 ring-[#d3e2f0]"
}

function rotuloFrequencia(frequencia: FrequenciaDia | null) {
  if (frequencia === "presente") return "presente"
  if (frequencia === "ausente") return "ausente"
  if (frequencia === "parcial") return "presença parcial"
  if (frequencia === "pendente") return "aula em andamento"
  return "sem lançamento de frequência"
}

function textoAula(situacao: DiaCalendario["aulas"][number]) {
  if (situacao.situacao === "presente" && situacao.atraso) return `Presente com atraso, check-in às ${situacao.horaCheckin}`
  if (situacao.situacao === "presente") return `Presente, check-in às ${situacao.horaCheckin}`
  if (situacao.situacao === "falta") return "Falta"
  if (situacao.situacao === "pendente") return "Aula em andamento"
  return "Aula prevista"
}

export function AcompanhamentoPainel({ alunoInicial }: { alunoInicial: string | null }) {
  const [dados, setDados] = useState<RespostaAcompanhamento | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [alunoId, setAlunoId] = useState(alunoInicial ?? "")
  const [cursor, setCursor] = useState<{ ano: number; mes: number } | null>(null)
  const [versao, setVersao] = useState(0)
  const [escolha, setEscolha] = useState<string | null>(null)
  const [disciplina, setDisciplina] = useState("")
  const [avaliacao, setAvaliacao] = useState("av2")
  const [valor, setValor] = useState("")
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    let ativo = true
    const params = new URLSearchParams()
    if (alunoId) params.set("alunoId", alunoId)
    if (cursor) {
      params.set("ano", String(cursor.ano))
      params.set("mes", String(cursor.mes))
    }
    api<RespostaAcompanhamento>(`/api/acompanhamento?${params}`, { cache: "no-store" })
      .then((resposta) => {
        if (!ativo) return
        setDados(resposta)
        setErro(null)
        setAlunoId((atual) => atual || resposta.aluno?.id || "")
        setCursor((atual) => atual ?? { ano: resposta.calendario.ano, mes: resposta.calendario.mes })
      })
      .catch((falha) => {
        if (!ativo) return
        setErro(falha instanceof Error ? falha.message : "Não foi possível carregar o acompanhamento.")
      })
    return () => {
      ativo = false
    }
  }, [alunoId, cursor, versao])

  const diaAtivo =
    dados?.calendario.dias.find((dia) => dia.data === escolha) ??
    dados?.calendario.dias.find((dia) => dia.ehHoje) ??
    dados?.calendario.dias.find((dia) => dia.noMes) ??
    null
  const disciplinaAtual = disciplina || dados?.materias[0]?.disciplina || ""

  async function lancarNota(evento: FormEvent) {
    evento.preventDefault()
    if (!dados?.aluno) return
    setSalvando(true)
    try {
      await api("/api/notas", {
        method: "POST",
        body: JSON.stringify({
          alunoId: dados.aluno.id,
          disciplina: disciplinaAtual,
          avaliacao,
          valor: Number(valor.replace(",", ".")),
        }),
      })
      toast.success("Nota gravada na base da instituição.")
      setValor("")
      setVersao((atual) => atual + 1)
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível lançar a nota.")
    } finally {
      setSalvando(false)
    }
  }

  function mudarMes(delta: number) {
    if (!dados) return
    const indice = dados.calendario.ano * 12 + (dados.calendario.mes - 1) + delta
    setCursor({ ano: Math.floor(indice / 12), mes: (indice % 12) + 1 })
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Base acadêmica</p>
        <h1 className="mt-1 text-3xl font-semibold">Acompanhamento do aluno</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#3e5a73]">
          Frequência, notas e calendário saem da mesma base da instituição. O dia com presença fica verde, o dia com
          falta fica vermelho, e provas e entregas aparecem na data.
        </p>
      </div>

      {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
      {!dados && !erro ? <p className="text-sm text-[#3e5a73]">Carregando o acompanhamento…</p> : null}

      {dados && dados.alunos.length === 0 ? (
        <p className="rounded-2xl bg-white px-5 py-8 text-sm ring-1 ring-[#d3e2f0]">
          Nenhum aluno cadastrado na base. O acompanhamento aparece depois do cadastro.
        </p>
      ) : null}

      {dados?.aluno && dados.frequencia ? (
        <>
          <div className="grid gap-2">
            <Label htmlFor="aluno-acompanhamento">Aluno</Label>
            <Select
              value={dados.aluno.id}
              onValueChange={(id) => {
                setAlunoId(id)
                setDisciplina("")
                setEscolha(null)
              }}
            >
              <SelectTrigger id="aluno-acompanhamento" className="h-11 w-full bg-white sm:max-w-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {dados.alunos.map((aluno) => (
                  <SelectItem key={aluno.id} value={aluno.id}>
                    {aluno.nome} · {aluno.periodo}º período
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <section className="rounded-2xl bg-[#01304f] p-5 text-white">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8ec8f5] uppercase">
              Período letivo {dados.periodoTexto}
            </p>
            <h2 className="mt-2 text-2xl font-semibold">{dados.aluno.nome}</h2>
            <p className="mt-1 text-sm text-white/90">
              {dados.aluno.periodo}º período · {dados.aluno.modulo} · matrícula {dados.aluno.matricula} ·{" "}
              {dados.aluno.idadeTexto}
            </p>
            <p className="mt-3 text-sm text-white/80">{dados.criterioTexto}</p>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <article className={cn("rounded-2xl p-5 ring-1", tomFrequencia(dados.frequencia.situacao))} role="status">
              <p className="text-sm font-semibold tracking-wide uppercase">Frequência</p>
              <p className="mt-2 text-4xl font-semibold">{dados.frequencia.percentualTexto}</p>
              <p className="mt-3 text-sm leading-6">{dados.frequencia.aviso}</p>
              <p className="mt-2 text-sm">
                {dados.frequencia.presentes} presenças · {dados.frequencia.faltas} faltas · {dados.frequencia.restantes}{" "}
                aulas ainda por acontecer
              </p>
              {dados.avisoMaterias ? <p className="mt-3 text-sm font-semibold leading-6">{dados.avisoMaterias}</p> : null}
            </article>
            <article
              className={cn(
                "rounded-2xl p-5 ring-1",
                dados.resumoNotas.abaixo > 0
                  ? "bg-[#fef3c7] text-[#92400e] ring-[#d97706]"
                  : "bg-[#dcfce7] text-[#14532d] ring-[#16a34a]",
              )}
              role="status"
            >
              <p className="text-sm font-semibold tracking-wide uppercase">Notas</p>
              <p className="mt-2 text-4xl font-semibold">
                {dados.resumoNotas.naMedia}
                <span className="text-lg font-medium"> / {dados.materias.length} na média</span>
              </p>
              <p className="mt-3 text-sm leading-6">{dados.resumoNotas.aviso}</p>
            </article>
          </div>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Matérias em curso</h2>
            <div className="grid gap-3">
              {dados.materias.map((materia) => (
                <MateriaCard key={materia.disciplina} materia={materia} />
              ))}
            </div>
          </section>

          <form onSubmit={lancarNota} className="rounded-2xl bg-white p-5 ring-1 ring-[#d3e2f0]">
            <h2 className="text-lg font-semibold">Lançar nota na base</h2>
            <p className="mt-1 text-sm text-[#3e5a73]">
              A nota entra no registro do aluno e o aviso da média é recalculado na hora.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_0.8fr_0.6fr_auto] sm:items-end">
              <div className="grid gap-1.5">
                <Label>Matéria</Label>
                <Select value={disciplinaAtual} onValueChange={setDisciplina}>
                  <SelectTrigger className="h-11 w-full bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dados.materias.map((materia) => (
                      <SelectItem key={materia.disciplina} value={materia.disciplina}>
                        {materia.disciplina}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Avaliação</Label>
                <Select value={avaliacao} onValueChange={setAvaliacao}>
                  <SelectTrigger className="h-11 w-full bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dados.avaliacoes.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="valor-nota">Nota</Label>
                <Input
                  id="valor-nota"
                  type="number"
                  min={0}
                  max={10}
                  step={0.1}
                  value={valor}
                  onChange={(evento) => setValor(evento.target.value)}
                  required
                  className="h-11"
                />
              </div>
              <Button type="submit" className="h-11" disabled={salvando}>
                Gravar
              </Button>
            </div>
          </form>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold capitalize">{dados.calendario.rotuloMes}</h2>
                <p className="text-sm text-[#3e5a73]">Calendário de {dados.aluno.nome}</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="h-10 bg-white" onClick={() => mudarMes(-1)} disabled={!dados.calendario.podeAnterior} aria-label="Mês anterior">
                  <ChevronLeft />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 bg-white"
                  onClick={() => {
                    const [ano, mes] = dados.relogio.data.split("-").map(Number)
                    setCursor({ ano, mes })
                    setEscolha(dados.relogio.data)
                  }}
                >
                  Hoje
                </Button>
                <Button type="button" variant="outline" className="h-10 bg-white" onClick={() => mudarMes(1)} disabled={!dados.calendario.podeProximo} aria-label="Próximo mês">
                  <ChevronRight />
                </Button>
              </div>
            </div>

            <ul className="flex flex-wrap gap-2 text-xs text-[#3e5a73]">
              <li className="rounded-full bg-[#bbf7d0] px-2 py-1 font-semibold text-[#14532d]">Presente</li>
              <li className="rounded-full bg-[#fecaca] px-2 py-1 font-semibold text-[#7f1d1d]">Ausente</li>
              <li className="rounded-full bg-[linear-gradient(90deg,#bbf7d0_50%,#fecaca_50%)] px-2 py-1 font-semibold text-[#01304f]">
                Presença parcial
              </li>
              <li className="rounded-full bg-[#01304f] px-2 py-1 font-semibold text-white">Prova</li>
              <li className="rounded-full bg-[#026bbf] px-2 py-1 font-semibold text-white">Entrega</li>
            </ul>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold tracking-wide text-[#3e5a73] uppercase sm:gap-2">
              {SEMANA.map((dia) => (
                <div key={dia} className="py-1">
                  {dia}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {dados.calendario.dias.map((dia) => {
                const ativo = diaAtivo?.data === dia.data
                return (
                  <button
                    key={dia.data}
                    type="button"
                    onClick={() => setEscolha(dia.data)}
                    aria-pressed={ativo}
                    aria-label={`${dia.dia}, ${rotuloFrequencia(dia.frequencia)}${dia.marcos.length ? `, ${dia.marcos.map((marco) => marco.detalhe).join(", ")}` : ""}`}
                    className={cn(
                      "flex min-h-16 flex-col rounded-xl p-1 text-left sm:min-h-24 sm:p-2",
                      fundoDia(dia),
                      !dia.noMes && "opacity-45",
                      ativo && "ring-2 ring-[#01304f] ring-offset-1",
                    )}
                  >
                    <span className="text-xs font-semibold sm:text-sm">{dia.dia}</span>
                    {dia.feriado ? <span className="truncate text-[10px] leading-4">{dia.feriado}</span> : null}
                    <span className="mt-auto space-y-0.5">
                      {dia.marcos.slice(0, 2).map((marco) => (
                        <span
                          key={marco.id}
                          className={
                            marco.tipo === "prova"
                              ? "block truncate rounded bg-[#01304f] px-1 text-[10px] leading-4 font-semibold text-white"
                              : "block truncate rounded bg-[#026bbf] px-1 text-[10px] leading-4 font-semibold text-white"
                          }
                        >
                          {marco.titulo}
                        </span>
                      ))}
                      {dia.marcos.length > 2 ? (
                        <span className="block text-[10px] font-semibold">+{dia.marcos.length - 2}</span>
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="text-sm text-[#3e5a73]">
              {dados.calendario.resumo.presentes} dias presentes · {dados.calendario.resumo.ausentes} dias ausentes ·{" "}
              {dados.calendario.resumo.parciais} presenças parciais neste mês. Feriado não conta como falta.
            </p>

            {diaAtivo ? (
              <article className="rounded-2xl bg-white p-5 ring-1 ring-[#d3e2f0]">
                <h3 className="text-lg font-semibold capitalize">
                  {rotuloDia(diaAtivo.diaSemana)}, {formatarData(diaAtivo.data)}
                </h3>
                {diaAtivo.feriado ? <p className="mt-2 text-sm font-medium">Feriado: {diaAtivo.feriado}</p> : null}
                {diaAtivo.antesDoCadastro ? (
                  <p className="mt-2 text-sm text-[#3e5a73]">Este dia é anterior ao cadastro e não entra na frequência.</p>
                ) : null}
                {diaAtivo.aulas.length === 0 && !diaAtivo.feriado ? (
                  <p className="mt-2 text-sm text-[#3e5a73]">Sem aula do período neste dia.</p>
                ) : null}
                <div className="mt-3 space-y-2">
                  {diaAtivo.aulas.map((aula) => (
                    <p key={aula.aulaId} className="text-sm leading-6">
                      <span className="font-semibold">
                        {aula.inicio}–{aula.fim} · {aula.disciplina}
                      </span>
                      <span className="text-[#3e5a73]">
                        {aula.professor ? ` · ${aula.professor}` : ""} · {aula.sala} · {textoAula(aula)}
                      </span>
                    </p>
                  ))}
                  {diaAtivo.marcos.map((marco) => (
                    <p key={marco.id} className="text-sm leading-6">
                      <Badge className={marco.tipo === "prova" ? "bg-[#01304f] text-white" : ""}>{marco.titulo}</Badge>{" "}
                      {marco.detalhe}
                      {marco.inicio ? ` · ${marco.inicio}${marco.fim ? `–${marco.fim}` : ""}` : ""}
                      {marco.sala ? ` · ${marco.sala}` : ""}
                    </p>
                  ))}
                </div>
              </article>
            ) : null}

            <div>
              <h3 className="text-lg font-semibold">Próximas provas e entregas</h3>
              {dados.proximos.length === 0 ? (
                <p className="mt-2 text-sm text-[#3e5a73]">Não há provas nem entregas pendentes neste período.</p>
              ) : (
                <ul className="mt-3 grid gap-2">
                  {dados.proximos.map((marco) => (
                    <li key={marco.id} className="rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-[#d3e2f0]">
                      <span className="font-semibold">{formatarData(marco.data)}</span> · {marco.detalhe}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      ) : null}
    </div>
  )
}

function MateriaCard({ materia }: { materia: MateriaVisao }) {
  const borda =
    materia.situacao === "na-media"
      ? "border-l-[#16a34a]"
      : materia.situacao === "abaixo"
        ? "border-l-[#dc2626]"
        : "border-l-[#94a3b8]"
  return (
    <article className={cn("rounded-2xl border-l-4 bg-white p-4 ring-1 ring-[#d3e2f0]", borda)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{materia.disciplina}</h3>
          {materia.professor ? <p className="text-sm text-[#3e5a73]">Docente: {materia.professor}</p> : null}
        </div>
        <Badge variant={materia.situacao === "abaixo" ? "destructive" : "secondary"}>
          Média {materia.mediaTexto}
        </Badge>
      </div>
      <p className="mt-2 text-sm leading-6">{materia.aviso}</p>
      <p
        className={cn(
          "mt-1 text-sm leading-6",
          materia.frequencia.situacao === "ok" || materia.frequencia.situacao === "aguardando"
            ? "text-[#3e5a73]"
            : "font-medium text-[#9f2d2d]",
        )}
      >
        {materia.frequencia.aviso}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {materia.notas.map((nota) => (
          <span key={nota.avaliacao} className="rounded-lg bg-[#f1f5f9] px-2 py-1 text-xs">
            <span className="text-[#3e5a73]">{nota.rotulo}</span>{" "}
            <span className="font-semibold">{nota.valorTexto}</span>
          </span>
        ))}
      </div>
    </article>
  )
}

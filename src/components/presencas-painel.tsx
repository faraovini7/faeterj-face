"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { GRADE, MODULOS } from "@/lib/grade"
import {
  FILTRO_INICIAL,
  filtrarPresencas,
  resumoDoRecorte,
  type FiltroPainel,
  type PontoSerie,
  type RegistroPainel,
} from "@/lib/painel-presencas"
import { formatarData, rotuloDia, diaSemanaDaData } from "@/lib/tempo"
import type { AlunoPublico, Periodo, Presenca } from "@/lib/tipos"
import { cn } from "@/lib/utils"

type Item = Presenca & { aluno: AlunoPublico | null }

const PAGINA = 8

function paraRegistro(item: Item): RegistroPainel {
  return {
    id: item.id,
    periodo: item.periodo,
    data: item.data,
    situacao: item.situacao,
    minutosAtraso: item.minutosAtraso,
    alunoNome: item.aluno?.nome ?? "Aluno removido",
    matricula: item.aluno?.matricula ?? "",
    disciplina: item.disciplina,
  }
}

function largura(valor: number, maior: number) {
  if (maior <= 0 || valor <= 0) return 0
  return Math.max(8, Math.round((valor / maior) * 100))
}

function useNumeroAnimado(valor: number) {
  const [mostrado, setMostrado] = useState(valor)
  const atual = useRef(valor)

  useEffect(() => {
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduzido) {
      atual.current = valor
      setMostrado(valor)
      return
    }
    const inicio = atual.current
    const partida = performance.now()
    let quadro = 0
    const passo = (agora: number) => {
      const progresso = Math.min(1, (agora - partida) / 700)
      const suave = 1 - (1 - progresso) ** 3
      const proximo = Math.round(inicio + (valor - inicio) * suave)
      atual.current = proximo
      setMostrado(proximo)
      if (progresso < 1) quadro = requestAnimationFrame(passo)
    }
    quadro = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(quadro)
  }, [valor])

  return mostrado
}

function GraficoFluxo({
  pontos,
  dataAtiva,
  onEscolher,
}: {
  pontos: PontoSerie[]
  dataAtiva: string | null
  onEscolher: (data: string) => void
}) {
  const [hover, setHover] = useState<number | null>(null)
  if (pontos.length === 0) return <p className="text-sm text-[#3e5a73]">Nenhum dia neste recorte.</p>

  const larguraSvg = 640
  const alturaSvg = 220
  const margem = { esquerda: 32, direita: 12, topo: 16, baixo: 32 }
  const maior = Math.max(...pontos.map((ponto) => ponto.total), 1)
  const internoLargura = larguraSvg - margem.esquerda - margem.direita
  const internoAltura = alturaSvg - margem.topo - margem.baixo
  const x = (indice: number) =>
    pontos.length === 1 ? margem.esquerda + internoLargura / 2 : margem.esquerda + (indice * internoLargura) / (pontos.length - 1)
  const y = (valor: number) => margem.topo + (1 - valor / maior) * internoAltura
  const base = margem.topo + internoAltura
  const linhaTotal = pontos
    .map((ponto, indice) => `${indice === 0 ? "M" : "L"} ${x(indice).toFixed(1)} ${y(ponto.total).toFixed(1)}`)
    .join(" ")
  const area = `${linhaTotal} L ${x(pontos.length - 1).toFixed(1)} ${base} L ${x(0).toFixed(1)} ${base} Z`
  const linhaAtraso = pontos
    .map((ponto, indice) => `${indice === 0 ? "M" : "L"} ${x(indice).toFixed(1)} ${y(ponto.atrasos).toFixed(1)}`)
    .join(" ")
  const ativo = hover ?? pontos.findIndex((ponto) => ponto.data === dataAtiva)
  const foco = ativo >= 0 ? pontos[ativo] : null
  const passoRotulo = Math.ceil(pontos.length / 6)

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${larguraSvg} ${alturaSvg}`} className="h-56 w-full" role="img" aria-label="Fluxo diário de check-ins">
        {[0, 0.5, 1].map((faixa) => {
          const linhaY = y(maior * (1 - faixa))
          return (
            <g key={faixa}>
              <line
                x1={margem.esquerda}
                x2={larguraSvg - margem.direita}
                y1={linhaY}
                y2={linhaY}
                stroke="#d3e2f0"
                strokeDasharray="3 4"
              />
              <text x={2} y={linhaY + 4} fill="#3e5a73" fontSize="11">
                {Math.round(maior * (1 - faixa))}
              </text>
            </g>
          )
        })}
        <path d={area} fill="#026bbf" opacity="0.16" className="painel-area" />
        <path
          key={linhaTotal}
          d={linhaTotal}
          pathLength={1}
          fill="none"
          stroke="#026bbf"
          strokeWidth="2.5"
          className="painel-linha"
        />
        <path
          key={`${linhaTotal}-pulso`}
          d={linhaTotal}
          pathLength={1}
          fill="none"
          stroke="#7fd0ff"
          strokeWidth="3"
          className="painel-pulso"
        />
        <path
          key={linhaAtraso}
          d={linhaAtraso}
          pathLength={1}
          fill="none"
          stroke="#9f2d2d"
          strokeWidth="2"
          className="painel-linha"
          style={{ animationDelay: "180ms" }}
        />
        {ativo >= 0 ? (
          <line
            x1={x(ativo)}
            x2={x(ativo)}
            y1={margem.topo}
            y2={base}
            stroke="#026bbf"
            strokeOpacity="0.35"
            strokeDasharray="3 4"
          />
        ) : null}
        {pontos.map((ponto, indice) => (
          <g key={ponto.data}>
            <circle cx={x(indice)} cy={y(ponto.total)} r={ativo === indice ? 6 : 3.5} fill="#026bbf" />
            <rect
              x={x(indice) - internoLargura / Math.max(pontos.length * 2, 2)}
              y={margem.topo}
              width={internoLargura / Math.max(pontos.length, 1)}
              height={internoAltura}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHover(indice)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onEscolher(ponto.data)}
            />
            {indice % passoRotulo === 0 || indice === pontos.length - 1 ? (
              <text x={x(indice)} y={alturaSvg - 8} textAnchor="middle" fill="#3e5a73" fontSize="11">
                {ponto.data.slice(8)}/{ponto.data.slice(5, 7)}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
      {foco ? (
        <div className="pointer-events-none absolute top-0 right-0 rounded-2xl bg-[#01304f] px-3 py-2 text-xs text-white shadow-lg">
          <p className="font-semibold">
            {foco.data.slice(8)}/{foco.data.slice(5, 7)}
          </p>
          <p>
            {foco.total} entradas · {foco.pontuais} no horário · {foco.atrasos} com atraso
          </p>
        </div>
      ) : null}
    </div>
  )
}

function GraficoRosca({
  pontuais,
  atrasos,
  situacao,
  onEscolher,
}: {
  pontuais: number
  atrasos: number
  situacao: "pontual" | "atraso" | null
  onEscolher: (situacao: "pontual" | "atraso") => void
}) {
  const total = pontuais + atrasos
  const taxa = total === 0 ? 0 : pontuais / total
  const raio = 42
  const circunferencia = 2 * Math.PI * raio
  const traco = circunferencia * taxa
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    const quadro = requestAnimationFrame(() => setPronto(true))
    return () => cancelAnimationFrame(quadro)
  }, [])
  const visivel = pronto ? traco : 0
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0" role="img" aria-label="Composição entre horário e atraso">
        <circle cx="60" cy="60" r={raio} fill="none" stroke="#f3d6d6" strokeWidth="14" />
        <circle
          cx="60"
          cy="60"
          r={raio}
          fill="none"
          stroke="#026bbf"
          strokeWidth="14"
          strokeDasharray={`${visivel} ${circunferencia - visivel}`}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
          className="painel-rosca"
        />
        <text x="60" y="58" textAnchor="middle" fontSize="20" fontWeight="700" fill="#01304f">
          {Math.round(taxa * 100)}%
        </text>
        <text x="60" y="74" textAnchor="middle" fontSize="9" fill="#3e5a73">
          no horário
        </text>
      </svg>
      <div className="grid w-full gap-2">
        <button
          type="button"
          aria-pressed={situacao === "pontual"}
          onClick={() => onEscolher("pontual")}
          className={cn(
            "rounded-2xl px-3 py-2 text-left ring-1 transition hover:-translate-y-0.5",
            situacao === "pontual" ? "bg-[#026bbf] text-white ring-[#026bbf]" : "bg-[#f1f5f9] ring-[#d3e2f0]",
          )}
        >
          <span className="block text-xs font-semibold tracking-wide uppercase">No horário</span>
          <span className="text-lg font-semibold">{pontuais}</span>
        </button>
        <button
          type="button"
          aria-pressed={situacao === "atraso"}
          onClick={() => onEscolher("atraso")}
          className={cn(
            "rounded-2xl px-3 py-2 text-left ring-1 transition hover:-translate-y-0.5",
            situacao === "atraso" ? "bg-[#01304f] text-white ring-[#01304f]" : "bg-[#f1f5f9] ring-[#d3e2f0]",
          )}
        >
          <span className="block text-xs font-semibold tracking-wide uppercase">Com atraso</span>
          <span className="text-lg font-semibold">{atrasos}</span>
        </button>
      </div>
    </div>
  )
}

export function PresencasPainel() {
  const [presencas, setPresencas] = useState<Item[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<FiltroPainel>(FILTRO_INICIAL)
  const [limite, setLimite] = useState(PAGINA)
  const [selecionada, setSelecionada] = useState<string | null>(null)
  const [barrasVisiveis, setBarrasVisiveis] = useState(false)

  useEffect(() => {
    const quadro = requestAnimationFrame(() => setBarrasVisiveis(true))
    return () => cancelAnimationFrame(quadro)
  }, [])

  useEffect(() => {
    api<{ presencas: Item[] }>("/api/presencas")
      .then((dados) => setPresencas(dados.presencas))
      .catch((falha) => setErro(falha instanceof Error ? falha.message : "Não foi possível carregar as presenças."))
  }, [])

  const registros = useMemo(() => (presencas ?? []).map(paraRegistro), [presencas])
  const resumo = useMemo(() => resumoDoRecorte(registros, filtro), [registros, filtro])
  const visiveis = useMemo(() => filtrarPresencas(registros, filtro), [registros, filtro])
  const porId = useMemo(() => new Map((presencas ?? []).map((item) => [item.id, item])), [presencas])
  const maiorPeriodo = Math.max(...resumo.periodos.map((item) => item.total), 0)
  const maiorDia = Math.max(...resumo.dias.map((item) => item.total), 0)
  const recorteAtivo = filtro.busca.trim() !== "" || filtro.periodo !== null || filtro.situacao !== null || filtro.data !== null
  const percentualPontual = resumo.cartoes.total === 0 ? 0 : Math.round((resumo.cartoes.pontuais * 100) / resumo.cartoes.total)
  const percentualAnimado = useNumeroAnimado(percentualPontual)
  const chaveRecorte = `${filtro.periodo ?? ""}-${filtro.data ?? ""}-${filtro.situacao ?? ""}-${filtro.busca}`
  const aberta = selecionada ? porId.get(selecionada) : undefined

  function aplicar(parcial: Partial<FiltroPainel>) {
    setLimite(PAGINA)
    setSelecionada(null)
    setFiltro((atual) => ({ ...atual, ...parcial }))
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Controle de presença</p>
        <h1 className="mt-1 text-3xl font-semibold">Dashboard do check-in</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#3e5a73]">
          Os cartões, o gráfico e o extrato leem a mesma base de check-in. Um toque no número, no dia ou no período
          recorta a mesa. O calendário de cada aluno continua no{" "}
          <Link href="/acompanhamento" className="font-semibold text-[#026bbf] underline-offset-2 hover:underline">
            acompanhamento
          </Link>
          .
        </p>
      </div>

      {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
      {presencas === null && !erro ? <p className="text-sm text-[#3e5a73]">Carregando o painel…</p> : null}

      {presencas ? (
        <>
          <section className="painel-faixa rounded-3xl px-5 pt-5 pb-16 text-white shadow-lg">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-[#8ec8f5] uppercase">Posição da frequência</p>
                <p className="mt-2 text-5xl font-semibold tracking-tight">{percentualAnimado}%</p>
                <p className="mt-1 text-sm text-white/80">das entradas deste recorte chegaram no horário.</p>
              </div>
              <p className="text-sm text-white/80">
                Média de atraso {resumo.cartoes.mediaAtraso === 1 ? "1 minuto" : `${resumo.cartoes.mediaAtraso} minutos`}
              </p>
            </div>
          </section>

          <div className="relative z-10 -mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <CartaoIndicador
              rotulo="Check-ins"
              valor={resumo.cartoes.total}
              detalhe="movimentos no recorte"
              ativo={filtro.situacao === null}
              onClick={() => aplicar({ situacao: null })}
            />
            <CartaoIndicador
              rotulo="No horário"
              valor={resumo.cartoes.pontuais}
              detalhe={`${percentualPontual}% da posição`}
              ativo={filtro.situacao === "pontual"}
              onClick={() => aplicar({ situacao: filtro.situacao === "pontual" ? null : "pontual" })}
            />
            <CartaoIndicador
              rotulo="Com atraso"
              valor={resumo.cartoes.atrasos}
              detalhe={
                resumo.cartoes.mediaAtraso === 1
                  ? "média de 1 minuto"
                  : `média de ${resumo.cartoes.mediaAtraso} minutos`
              }
              ativo={filtro.situacao === "atraso"}
              onClick={() => aplicar({ situacao: filtro.situacao === "atraso" ? null : "atraso" })}
            />
            <CartaoIndicador
              rotulo="Alunos"
              valor={resumo.cartoes.alunos}
              detalhe="pessoas distintas"
              ativo={false}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]">
            <section className="rounded-2xl bg-white p-4 shadow-lg ring-1 ring-[#d3e2f0]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Fluxo de entradas</h2>
                <p className="text-xs text-[#3e5a73]">
                  <span className="mr-2 inline-block size-2 rounded-full bg-[#026bbf]" />
                  total
                  <span className="mr-2 ml-3 inline-block size-2 rounded-full bg-[#9f2d2d]" />
                  atraso
                </p>
              </div>
              <div className="mt-3">
                <GraficoFluxo
                  pontos={resumo.serie}
                  dataAtiva={filtro.data}
                  onEscolher={(data) => aplicar({ data: filtro.data === data ? null : data })}
                />
              </div>
            </section>
            <section className="rounded-2xl bg-white p-4 shadow-lg ring-1 ring-[#d3e2f0]">
              <h2 className="text-sm font-semibold">Composição</h2>
              <div className="mt-4">
                <GraficoRosca
                  pontuais={resumo.cartoes.pontuais}
                  atrasos={resumo.cartoes.atrasos}
                  situacao={filtro.situacao}
                  onEscolher={(situacao) => aplicar({ situacao: filtro.situacao === situacao ? null : situacao })}
                />
              </div>
            </section>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
              <h2 className="text-sm font-semibold">Por período</h2>
              <div className="mt-3 space-y-2">
                {resumo.periodos.map((item) => {
                  const ativo = filtro.periodo === item.periodo
                  return (
                    <button
                      key={item.periodo}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => aplicar({ periodo: ativo ? null : item.periodo })}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition",
                        ativo ? "bg-[#026bbf] text-white" : "hover:bg-[#f1f5f9]",
                      )}
                    >
                      <span className="w-8 text-sm font-semibold">{item.periodo}º</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e7eef5]">
                        <span
                          className={cn("painel-barra block h-full rounded-full", ativo ? "bg-white" : "bg-[#026bbf]")}
                          style={{ width: barrasVisiveis ? `${largura(item.total, maiorPeriodo)}%` : "0%" }}
                        />
                      </span>
                      <span className="w-10 text-right text-sm font-semibold">{item.total}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
              <h2 className="text-sm font-semibold">Últimos dias com check-in</h2>
              <div className="mt-3 space-y-2">
                {resumo.dias.length === 0 ? <p className="text-sm text-[#3e5a73]">Nenhum dia neste recorte.</p> : null}
                {resumo.dias.map((item) => {
                  const ativo = filtro.data === item.data
                  return (
                    <button
                      key={item.data}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => aplicar({ data: ativo ? null : item.data })}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition",
                        ativo ? "bg-[#026bbf] text-white" : "hover:bg-[#f1f5f9]",
                      )}
                    >
                      <span className="w-28 shrink-0 text-sm font-semibold capitalize">
                        {rotuloDia(diaSemanaDaData(item.data)).slice(0, 3)} {item.data.slice(8)}/{item.data.slice(5, 7)}
                      </span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e7eef5]">
                        <span
                          className={cn("painel-barra block h-full rounded-full", ativo ? "bg-white" : "bg-[#01304f]")}
                          style={{ width: barrasVisiveis ? `${largura(item.total, maiorDia)}%` : "0%" }}
                        />
                      </span>
                      <span className="w-10 text-right text-sm font-semibold">{item.total}</span>
                    </button>
                  )
                })}
              </div>
            </section>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              value={filtro.busca}
              onChange={(evento) => aplicar({ busca: evento.target.value })}
              placeholder="Buscar aluno, matrícula ou disciplina"
              aria-label="Buscar no controle de presença"
              className="h-11 bg-white sm:max-w-md"
            />
            {recorteAtivo ? (
              <Button type="button" variant="outline" className="h-11" onClick={() => aplicar(FILTRO_INICIAL)}>
                Limpar recorte
              </Button>
            ) : null}
            <p className="text-sm text-[#3e5a73] sm:ml-auto">
              Extrato · {visiveis.length} {visiveis.length === 1 ? "registro" : "registros"}
            </p>
          </div>

          {aberta ? <Detalhe presenca={aberta} /> : null}

          {visiveis.length === 0 ? (
            <p className="rounded-2xl bg-white px-5 py-8 text-sm ring-1 ring-[#d3e2f0]">
              {presencas.length === 0
                ? "Nenhuma presença registrada. O primeiro check-in com rosto cadastrado aparece aqui."
                : "Nenhum check-in neste recorte."}
            </p>
          ) : (
            <div key={chaveRecorte} className="grid gap-2">
              {visiveis.slice(0, limite).map((registro, indice) => {
                const item = porId.get(registro.id)
                if (!item) return null
                const professor = GRADE.find((aula) => aula.id === item.aulaId)?.professor
                const ativo = selecionada === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => setSelecionada(ativo ? null : item.id)}
                    className={cn(
                      "painel-item rounded-2xl bg-white p-4 text-left shadow-sm ring-1 transition hover:-translate-y-0.5",
                      ativo ? "ring-[#026bbf]" : "ring-[#d3e2f0]",
                    )}
                    style={{ animationDelay: `${Math.min(indice, 7) * 45}ms` }}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-semibold">{registro.alunoNome}</p>
                        <p className="text-sm text-[#3e5a73]">
                          {item.periodo}º período · {MODULOS[item.periodo]} · {registro.matricula || "sem matrícula"}
                        </p>
                        <p className="mt-1 text-sm font-medium">{item.disciplina}</p>
                        <p className="text-sm text-[#3e5a73]">
                          {formatarData(item.data)} · {item.hora} · {item.inicioAula}–{item.fimAula}
                          {professor ? ` · ${professor}` : ""}
                        </p>
                      </div>
                      {item.situacao === "atraso" ? (
                        <Badge className="bg-[#01304f] text-white">Atraso de {item.minutosAtraso} min</Badge>
                      ) : (
                        <Badge variant="secondary">No horário</Badge>
                      )}
                    </div>
                  </button>
                )
              })}
              {visiveis.length > limite ? (
                <Button type="button" variant="outline" className="h-11" onClick={() => setLimite((atual) => atual + PAGINA)}>
                  Mostrar mais {Math.min(PAGINA, visiveis.length - limite)}
                </Button>
              ) : null}
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}

function CartaoIndicador({
  rotulo,
  valor,
  detalhe,
  ativo,
  onClick,
}: {
  rotulo: string
  valor: number
  detalhe: string
  ativo: boolean
  onClick?: () => void
}) {
  const exibido = useNumeroAnimado(valor)
  const classe = cn(
    "painel-cartao rounded-2xl px-4 py-4 text-left shadow-lg ring-1 transition hover:-translate-y-1 hover:shadow-xl",
    ativo ? "bg-[#026bbf] text-white ring-[#026bbf]" : "bg-white text-[#01304f] ring-[#d3e2f0]",
  )
  const corpo = (
    <>
      <p className={cn("text-xs font-semibold tracking-wide uppercase", ativo ? "text-white/80" : "text-[#3e5a73]")}>
        {rotulo}
      </p>
      <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums">{exibido}</p>
      <p className={cn("mt-1 text-xs", ativo ? "text-white/80" : "text-[#3e5a73]")}>{detalhe}</p>
    </>
  )
  if (!onClick) return <div className={classe}>{corpo}</div>
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} className={classe}>
      {corpo}
    </button>
  )
}

function Detalhe({ presenca }: { presenca: Item }) {
  const professor = GRADE.find((aula) => aula.id === presenca.aulaId)?.professor
  return (
    <article className="painel-item rounded-2xl border-l-4 border-l-[#026bbf] bg-white p-5 shadow-sm ring-1 ring-[#d3e2f0]">
      <p className="text-xs font-semibold tracking-wide text-[#026bbf] uppercase">Registro selecionado</p>
      <h2 className="mt-1 text-xl font-semibold">{presenca.aluno?.nome ?? "Aluno removido"}</h2>
      <p className="mt-1 text-sm text-[#3e5a73]">
        {presenca.disciplina}
        {professor ? ` · docente ${professor}` : ""} · {presenca.sala}
      </p>
      <p className="mt-3 text-sm leading-6">{presenca.mensagem}</p>
    </article>
  )
}

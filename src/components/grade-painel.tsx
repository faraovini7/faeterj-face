"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { rotuloDia } from "@/lib/tempo"
import type { Aula, Periodo, ResultadoGrade } from "@/lib/tipos"

type Resposta = {
  relogio: { hora: string; dia: string; dataFormatada: string }
  periodos: {
    periodo: Periodo
    modulo: string
    aulas: Aula[]
    semHorario: { disciplina: string; professor: string | null; sala: string; cargaHoraria: string }[]
    agora: ResultadoGrade
  }[]
}

const DIAS = [1, 2, 3, 4, 5]

function docentesConfirmados(aulas: Aula[]) {
  const vistos = new Map<string, string>()
  for (const aula of aulas) {
    if (aula.professor && !vistos.has(aula.disciplina)) vistos.set(aula.disciplina, aula.professor)
  }
  return [...vistos.entries()].map(([disciplina, professor]) => ({ disciplina, professor }))
}

export function GradePainel() {
  const [dados, setDados] = useState<Resposta | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>(1)

  useEffect(() => {
    api<Resposta>("/api/grade")
      .then(setDados)
      .catch((falha) => setErro(falha instanceof Error ? falha.message : "Não foi possível carregar a grade."))
  }, [])

  const selecionado = dados?.periodos.find((item) => item.periodo === periodo)
  const docentes = selecionado ? docentesConfirmados(selecionado.aulas) : []

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Matriz curricular</p>
        <h1 className="mt-1 text-3xl font-semibold">Grade de Sistemas para Internet</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#3e5a73]">
          As disciplinas são as da matriz da FAETERJ Barra Mansa. O turno noturno tem dois blocos, 19:00–20:40 e
          20:50–22:30, de segunda a sexta. O docente de cada matéria vem do cadastro de professores e aparece no
          horário, no check-in e no calendário do aluno.
        </p>
      </div>

      {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
      {!dados && !erro ? <p className="text-sm text-[#3e5a73]">Carregando a grade…</p> : null}

      {dados && selecionado ? (
        <>
          <div className="flex flex-wrap gap-2">
            {dados.periodos.map((item) => (
              <Button
                key={item.periodo}
                type="button"
                variant={item.periodo === periodo ? "default" : "outline"}
                className="h-10"
                onClick={() => setPeriodo(item.periodo)}
              >
                {item.periodo}º período
              </Button>
            ))}
          </div>

          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
            <h2 className="text-sm font-semibold">Docentes confirmados neste período</h2>
            {docentes.length === 0 ? (
              <p className="mt-2 text-sm text-[#3e5a73]">Nenhuma disciplina deste período tem docente confirmado.</p>
            ) : (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {docentes.map((item) => (
                  <li key={item.disciplina} className="rounded-xl bg-[#f1f5f9] px-3 py-2">
                    <p className="text-sm font-semibold">{item.disciplina}</p>
                    <p className="text-sm text-[#026bbf]">{item.professor}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {selecionado.semHorario.length > 0 ? (
            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
              <h2 className="text-sm font-semibold">Matérias acrescentadas, com horário em aberto</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {selecionado.semHorario.map((item) => (
                  <li key={item.disciplina} className="rounded-xl bg-[#f1f5f9] px-3 py-2">
                    <p className="text-sm font-semibold">{item.disciplina}</p>
                    <p className="text-sm text-[#026bbf]">{item.professor ?? "Sem docente"}</p>
                    <p className="text-xs text-[#3e5a73]">
                      {item.sala} · {item.cargaHoraria}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="rounded-2xl bg-[#01304f] p-5 text-white">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#8ec8f5] uppercase">
              {dados.relogio.dia}, {dados.relogio.dataFormatada} · {dados.relogio.hora}
            </p>
            <h2 className="mt-2 text-xl font-semibold">
              {selecionado.periodo}º período · {selecionado.modulo}
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/90">{selecionado.agora.mensagem}</p>
            {selecionado.agora.situacao === "atraso" ? (
              <Badge className="mt-3 bg-white text-[#01304f]">Check-in neste horário entra com atraso</Badge>
            ) : null}
          </section>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {DIAS.map((dia) => (
              <section key={dia} className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-[#d3e2f0]">
                <h3 className="px-1 pb-2 text-sm font-semibold capitalize">{rotuloDia(dia)}</h3>
                <div className="space-y-2">
                  {selecionado.aulas
                    .filter((aula) => aula.diaSemana === dia)
                    .map((aula) => {
                      const atual = selecionado.agora.aula?.id === aula.id && selecionado.agora.registraPresenca
                      return (
                        <article
                          key={aula.id}
                          className={
                            atual
                              ? "rounded-xl bg-[#026bbf] p-3 text-white"
                              : "rounded-xl bg-[#f1f5f9] p-3"
                          }
                        >
                          <p className="text-xs font-semibold">
                            {aula.inicio}–{aula.fim}
                          </p>
                          <p className="mt-1 text-sm font-semibold">{aula.disciplina}</p>
                          {aula.professor ? (
                            <p className={atual ? "mt-1 text-sm font-semibold text-white" : "mt-1 text-sm font-semibold text-[#026bbf]"}>
                              {aula.professor}
                            </p>
                          ) : null}
                          <p className={atual ? "text-xs text-white/80" : "text-xs text-[#3e5a73]"}>
                            {aula.sala} · {aula.cargaHoraria}
                          </p>
                        </article>
                      )
                    })}
                </div>
              </section>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

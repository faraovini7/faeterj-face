"use client"

import { useEffect, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"
import { MODULOS, PERIODOS } from "@/lib/grade"
import { rotuloDia } from "@/lib/tempo"
import type { Periodo } from "@/lib/tipos"

type Materia = {
  periodo: Periodo
  disciplina: string
  professorId: string | null
  horarios: { diaSemana: number; inicio: string; fim: string; sala: string }[]
  acrescentada: boolean
  sala: string
  cargaHoraria: string
}

type Professor = {
  id: string
  nome: string
  email: string
  materias: { periodo: Periodo; disciplina: string }[]
}

type Resposta = {
  professores: Professor[]
  materias: Materia[]
}

const SEM_DOCENTE = "sem-docente"

function chaveMateria(periodo: Periodo, disciplina: string) {
  return `${periodo}|${disciplina}`
}

export function ProfessoresPainel() {
  const [dados, setDados] = useState<Resposta | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [salvando, setSalvando] = useState(false)
  const [periodo, setPeriodo] = useState<Periodo>(1)
  const [salvandoMateria, setSalvandoMateria] = useState<string | null>(null)
  const [edicao, setEdicao] = useState<Professor | null>(null)
  const [edicaoNome, setEdicaoNome] = useState("")
  const [edicaoEmail, setEdicaoEmail] = useState("")
  const [exclusao, setExclusao] = useState<Professor | null>(null)
  const [materiaNome, setMateriaNome] = useState("")
  const [materiaDia, setMateriaDia] = useState("sem-horario")
  const [materiaBloco, setMateriaBloco] = useState("1")
  const [materiaSala, setMateriaSala] = useState("")
  const [materiaCarga, setMateriaCarga] = useState("")
  const [materiaExclusao, setMateriaExclusao] = useState<Materia | null>(null)

  useEffect(() => {
    let ativo = true
    api<Resposta>("/api/professores")
      .then((resposta) => {
        if (!ativo) return
        setDados(resposta)
        setErro(null)
      })
      .catch((falha) => {
        if (!ativo) return
        setErro(falha instanceof Error ? falha.message : "Não foi possível carregar os professores.")
      })
    return () => {
      ativo = false
    }
  }, [])

  async function criar(evento: FormEvent) {
    evento.preventDefault()
    setSalvando(true)
    try {
      const resposta = await api<Resposta>("/api/professores", {
        method: "POST",
        body: JSON.stringify({ nome, email }),
      })
      setDados(resposta)
      setNome("")
      setEmail("")
      toast.success("Professor cadastrado. Escolha as matérias dele abaixo.")
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível cadastrar.")
    } finally {
      setSalvando(false)
    }
  }

  async function atribuir(materia: Materia, valor: string) {
    const chave = chaveMateria(materia.periodo, materia.disciplina)
    setSalvandoMateria(chave)
    try {
      const resposta = await api<Resposta>("/api/docencias", {
        method: "PUT",
        body: JSON.stringify({
          periodo: materia.periodo,
          disciplina: materia.disciplina,
          professorId: valor === SEM_DOCENTE ? null : valor,
        }),
      })
      setDados(resposta)
      const professor = resposta.professores.find((item) => item.id === valor)
      toast.success(
        professor
          ? `${materia.disciplina} ficou com ${professor.nome}.`
          : `${materia.disciplina} ficou sem docente.`,
      )
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível salvar a matéria.")
    } finally {
      setSalvandoMateria(null)
    }
  }

  async function salvarEdicao(evento: FormEvent) {
    evento.preventDefault()
    if (!edicao) return
    setSalvando(true)
    try {
      const resposta = await api<Resposta>(`/api/professores/${edicao.id}`, {
        method: "PATCH",
        body: JSON.stringify({ nome: edicaoNome, email: edicaoEmail }),
      })
      setDados(resposta)
      setEdicao(null)
      toast.success("Dados do professor atualizados.")
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível atualizar.")
    } finally {
      setSalvando(false)
    }
  }

  async function adicionarMateria(evento: FormEvent) {
    evento.preventDefault()
    setSalvando(true)
    try {
      const resposta = await api<Resposta>("/api/materias", {
        method: "POST",
        body: JSON.stringify({
          disciplina: materiaNome,
          periodo,
          diaSemana: materiaDia === "sem-horario" ? null : Number(materiaDia),
          bloco: materiaDia === "sem-horario" ? null : Number(materiaBloco),
          sala: materiaSala,
          cargaHoraria: materiaCarga,
        }),
      })
      setDados(resposta)
      setMateriaNome("")
      setMateriaDia("sem-horario")
      setMateriaBloco("1")
      setMateriaSala("")
      setMateriaCarga("")
      toast.success("Matéria acrescentada na grade deste período.")
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível acrescentar a matéria.")
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusaoMateria() {
    if (!materiaExclusao) return
    try {
      const resposta = await api<Resposta>("/api/materias", {
        method: "DELETE",
        body: JSON.stringify({ periodo: materiaExclusao.periodo, disciplina: materiaExclusao.disciplina }),
      })
      setDados(resposta)
      setMateriaExclusao(null)
      toast.success("Matéria removida da grade.")
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível remover a matéria.")
    }
  }

  async function confirmarExclusao() {
    if (!exclusao) return
    try {
      const resposta = await api<Resposta>(`/api/professores/${exclusao.id}`, { method: "DELETE" })
      setDados(resposta)
      setExclusao(null)
      toast.success("Professor removido. As matérias dele ficaram sem docente.")
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível excluir.")
    }
  }

  const materias = dados?.materias.filter((materia) => materia.periodo === periodo) ?? []
  const professores = dados?.professores ?? []

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Docentes</p>
        <h1 className="mt-1 text-3xl font-semibold">Professores e matérias</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#3e5a73]">
          Cadastre quem leciona em Sistemas para Internet e ligue cada professor à disciplina do período. Quando a
          instituição incluir uma matéria nova, acrescente o nome na grade do período. A mesma pessoa pode ter várias
          matérias. O nome escolhido aparece na grade, no check-in e no acompanhamento do aluno.
        </p>
      </div>

      <form onSubmit={criar} className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0] sm:p-5 md:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="professor-nome">Nome do professor</Label>
          <Input
            id="professor-nome"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            required
            minLength={3}
            className="h-11"
            placeholder="Nome completo"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="professor-email">E-mail</Label>
          <Input
            id="professor-email"
            type="email"
            value={email}
            onChange={(evento) => setEmail(evento.target.value)}
            className="h-11"
            placeholder="Opcional"
          />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" className="h-11" disabled={salvando}>
            {salvando ? "Salvando…" : "Cadastrar professor"}
          </Button>
        </div>
      </form>

      {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
      {!dados && !erro ? <p className="text-sm text-[#3e5a73]">Carregando professores…</p> : null}

      {dados ? (
        <>
          <div className="flex flex-wrap gap-2">
            {PERIODOS.map((item) => (
              <Button
                key={item}
                type="button"
                variant={item === periodo ? "default" : "outline"}
                className="h-10"
                onClick={() => setPeriodo(item)}
              >
                {item}º período
              </Button>
            ))}
          </div>

          <form onSubmit={adicionarMateria} className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0] sm:p-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <h2 className="text-xl font-semibold">Nova matéria no {periodo}º período</h2>
              <p className="mt-1 text-sm leading-6 text-[#3e5a73]">
                Escreva a disciplina que passar a existir na grade. Se o dia e o bloco ainda não foram definidos, deixe
                o horário em aberto. Um bloco ocupado continua com a matéria que já está nele.
              </p>
            </div>
            <div className="grid gap-1.5 md:col-span-2">
              <Label htmlFor="materia-nome">Nome da matéria</Label>
              <Input
                id="materia-nome"
                value={materiaNome}
                onChange={(evento) => setMateriaNome(evento.target.value)}
                required
                minLength={3}
                className="h-11"
                placeholder="Nome da disciplina"
              />
            </div>
            <div className="grid gap-1.5">
              <Label>Dia da semana</Label>
              <Select value={materiaDia} onValueChange={setMateriaDia}>
                <SelectTrigger className="h-11 w-full">
                  <SelectValue placeholder="Dia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sem-horario">Horário ainda em aberto</SelectItem>
                  {[1, 2, 3, 4, 5].map((dia) => (
                    <SelectItem key={dia} value={String(dia)}>
                      {rotuloDia(dia).replace(/^./, (letra) => letra.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {materiaDia === "sem-horario" ? (
              <div className="grid gap-1.5">
                <Label>Bloco</Label>
                <p className="flex h-11 items-center text-sm text-[#3e5a73]">O horário fica em aberto.</p>
              </div>
            ) : (
              <div className="grid gap-1.5">
                <Label>Bloco</Label>
                <Select value={materiaBloco} onValueChange={setMateriaBloco}>
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue placeholder="Bloco" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">19:00–20:40</SelectItem>
                    <SelectItem value="2">20:50–22:30</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="materia-sala">Sala</Label>
              <Input
                id="materia-sala"
                value={materiaSala}
                onChange={(evento) => setMateriaSala(evento.target.value)}
                className="h-11"
                placeholder="Opcional"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="materia-carga">Carga horária</Label>
              <Input
                id="materia-carga"
                value={materiaCarga}
                onChange={(evento) => setMateriaCarga(evento.target.value)}
                className="h-11"
                placeholder="Opcional, por exemplo 60 horas"
              />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" className="h-11" disabled={salvando}>
                {salvando ? "Salvando…" : "Adicionar matéria"}
              </Button>
            </div>
          </form>

          <section className="space-y-3">
            <div>
              <h2 className="text-xl font-semibold">
                {periodo}º período · {MODULOS[periodo]}
              </h2>
              <p className="mt-1 text-sm text-[#3e5a73]">
                Cada disciplina tem um docente. Trocar o nome vale para todos os horários daquela matéria.
              </p>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              {materias.map((materia) => {
                const chave = chaveMateria(materia.periodo, materia.disciplina)
                return (
                  <article key={chave} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold">{materia.disciplina}</h3>
                      {materia.acrescentada ? (
                        <span className="shrink-0 rounded-full bg-[#e7f1fa] px-2 py-0.5 text-xs font-semibold text-[#026bbf]">
                          Acrescentada
                        </span>
                      ) : null}
                    </div>
                    {materia.horarios.length === 0 ? (
                      <p className="mt-2 text-sm text-[#3e5a73]">
                        Horário ainda em aberto
                        {materia.cargaHoraria && materia.cargaHoraria !== "A definir" ? ` · ${materia.cargaHoraria}` : ""}
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1 text-sm text-[#3e5a73]">
                        {materia.horarios.map((horario) => (
                          <li key={`${horario.diaSemana}-${horario.inicio}`}>
                            {rotuloDia(horario.diaSemana)} · {horario.inicio}–{horario.fim} · {horario.sala}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 grid gap-1.5">
                      <Label htmlFor={`docente-${chave}`}>Professor da matéria</Label>
                      <Select
                        value={materia.professorId ?? SEM_DOCENTE}
                        onValueChange={(valor) => void atribuir(materia, valor)}
                        disabled={salvandoMateria === chave}
                      >
                        <SelectTrigger id={`docente-${chave}`} className="h-11 w-full">
                          <SelectValue placeholder="Escolha o professor" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={SEM_DOCENTE}>Sem docente</SelectItem>
                          {professores.map((professor) => (
                            <SelectItem key={professor.id} value={professor.id}>
                              {professor.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {materia.acrescentada ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-3 h-10"
                        onClick={() => setMateriaExclusao(materia)}
                      >
                        <Trash2 />
                        Remover matéria
                      </Button>
                    ) : null}
                  </article>
                )
              })}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Quadro de professores</h2>
            {professores.length === 0 ? (
              <p className="rounded-xl bg-white px-4 py-6 text-sm ring-1 ring-[#d3e2f0]">Nenhum professor cadastrado.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {professores.map((professor) => (
                  <article key={professor.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
                    <h3 className="font-semibold">{professor.nome}</h3>
                    <p className="text-sm text-[#3e5a73]">{professor.email || "Sem e-mail"}</p>
                    {professor.materias.length === 0 ? (
                      <p className="mt-3 text-sm text-[#3e5a73]">Nenhuma matéria atribuída.</p>
                    ) : (
                      <ul className="mt-3 space-y-1 text-sm">
                        {professor.materias.map((materia) => (
                          <li key={chaveMateria(materia.periodo, materia.disciplina)}>
                            <span className="font-semibold text-[#026bbf]">{materia.periodo}º</span> {materia.disciplina}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="h-10"
                        onClick={() => {
                          setEdicao(professor)
                          setEdicaoNome(professor.nome)
                          setEdicaoEmail(professor.email)
                        }}
                      >
                        Editar
                      </Button>
                      <Button type="button" variant="destructive" className="h-10" onClick={() => setExclusao(professor)}>
                        <Trash2 />
                        Excluir
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      <Dialog open={Boolean(edicao)} onOpenChange={(aberto) => !aberto && setEdicao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar professor</DialogTitle>
            <DialogDescription>O nome atualizado passa a aparecer nas matérias que ele já leciona.</DialogDescription>
          </DialogHeader>
          <form id="editar-professor" onSubmit={salvarEdicao} className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="editar-professor-nome">Nome do professor</Label>
              <Input
                id="editar-professor-nome"
                value={edicaoNome}
                onChange={(evento) => setEdicaoNome(evento.target.value)}
                required
                minLength={3}
                className="h-11"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="editar-professor-email">E-mail</Label>
              <Input
                id="editar-professor-email"
                type="email"
                value={edicaoEmail}
                onChange={(evento) => setEdicaoEmail(evento.target.value)}
                className="h-11"
                placeholder="Opcional"
              />
            </div>
          </form>
          <DialogFooter>
            <Button type="submit" form="editar-professor" className="h-11" disabled={salvando}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(materiaExclusao)} onOpenChange={(aberto) => !aberto && setMateriaExclusao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover {materiaExclusao?.disciplina}?</DialogTitle>
            <DialogDescription>
              A matéria sai da grade deste período. O docente deixa de aparecer nela. As matérias da matriz oficial
              permanecem.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setMateriaExclusao(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmarExclusaoMateria()}>
              Remover matéria
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(exclusao)} onOpenChange={(aberto) => !aberto && setExclusao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir {exclusao?.nome}?</DialogTitle>
            <DialogDescription>
              As matérias deste professor ficam sem docente. Os alunos e as presenças permanecem na base.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setExclusao(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmarExclusao()}>
              Excluir professor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

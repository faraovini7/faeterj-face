"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Camera, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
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
import { calcularIdade, idadePorExtenso } from "@/lib/idade"
import type { AlunoPublico, Periodo } from "@/lib/tipos"
import { carregarModelos, type FaceApi } from "@/reconhecimento/modelos"
import { carregarImagem, descritorDeDeteccao, fotoQuadrada, lerRostos, mediaDasAmostras } from "@/reconhecimento/ler-rosto"

type Formulario = {
  nome: string
  matricula: string
  email: string
  nascimento: string
  periodo: string
}

const VAZIO: Formulario = { nome: "", matricula: "", email: "", nascimento: "", periodo: "1" }

function paraCorpo(formulario: Formulario) {
  return { ...formulario, periodo: Number(formulario.periodo) }
}

export function AlunosPainel() {
  const [alunos, setAlunos] = useState<AlunoPublico[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [formulario, setFormulario] = useState<Formulario>(VAZIO)
  const [edicaoForm, setEdicaoForm] = useState<Formulario>(VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [hoje, setHoje] = useState<string>("")
  const [edicao, setEdicao] = useState<AlunoPublico | null>(null)
  const [exclusao, setExclusao] = useState<AlunoPublico | null>(null)
  const [biometria, setBiometria] = useState<AlunoPublico | null>(null)

  async function carregar() {
    try {
      const dados = await api<{ alunos: AlunoPublico[] }>("/api/alunos")
      setAlunos(dados.alunos)
      setErro(null)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar os alunos.")
    }
  }

  useEffect(() => {
    let ativo = true
    api<{ alunos: AlunoPublico[] }>("/api/alunos")
      .then((dados) => {
        if (!ativo) return
        setAlunos(dados.alunos)
        setErro(null)
      })
      .catch((falha) => {
        if (!ativo) return
        setErro(falha instanceof Error ? falha.message : "Não foi possível carregar os alunos.")
      })
    api<{ data: string }>("/api/relogio")
      .then((relogio) => {
        if (ativo) setHoje(relogio.data)
      })
      .catch(() => {
        if (ativo) setHoje("")
      })
    return () => {
      ativo = false
    }
  }, [])

  async function criar(evento: FormEvent) {
    evento.preventDefault()
    setSalvando(true)
    try {
      await api("/api/alunos", { method: "POST", body: JSON.stringify(paraCorpo(formulario)) })
      setFormulario(VAZIO)
      toast.success("Aluno cadastrado. Agora capture a biometria facial.")
      await carregar()
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível cadastrar.")
    } finally {
      setSalvando(false)
    }
  }

  async function salvarEdicao(evento: FormEvent) {
    evento.preventDefault()
    if (!edicao) return
    setSalvando(true)
    try {
      await api(`/api/alunos/${edicao.id}`, { method: "PATCH", body: JSON.stringify(paraCorpo(edicaoForm)) })
      setEdicao(null)
      toast.success("Dados do aluno atualizados.")
      await carregar()
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível atualizar.")
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusao() {
    if (!exclusao) return
    try {
      await api(`/api/alunos/${exclusao.id}`, { method: "DELETE" })
      setExclusao(null)
      toast.success("Aluno removido.")
      await carregar()
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : "Não foi possível excluir.")
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Cadastro</p>
        <h1 className="mt-1 text-3xl font-semibold">Alunos e biometria</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#3e5a73]">
          Cada aluno fica ligado ao período que cursa. A biometria facial é a chave do check-in, e a idade sai da
          data de nascimento.
        </p>
      </div>

      <form onSubmit={criar} className="grid gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0] sm:p-5 md:grid-cols-2">
        <Campo rotulo="Nome completo" valor={formulario.nome} onChange={(nome) => setFormulario({ ...formulario, nome })} />
        <Campo rotulo="Matrícula" valor={formulario.matricula} onChange={(matricula) => setFormulario({ ...formulario, matricula })} />
        <Campo rotulo="E-mail" tipo="email" valor={formulario.email} onChange={(email) => setFormulario({ ...formulario, email })} />
        <Campo rotulo="Nascimento" tipo="date" valor={formulario.nascimento} onChange={(nascimento) => setFormulario({ ...formulario, nascimento })} />
        <div className="md:col-span-2">
          <PeriodoSelect valor={formulario.periodo} onChange={(periodo) => setFormulario({ ...formulario, periodo })} />
        </div>
        <div className="md:col-span-2">
          <Button type="submit" className="h-11" disabled={salvando}>
            {salvando ? "Salvando…" : "Cadastrar aluno"}
          </Button>
        </div>
      </form>

      {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
      {alunos === null && !erro ? <p className="text-sm text-[#3e5a73]">Carregando alunos…</p> : null}
      {alunos?.length === 0 ? (
        <p className="rounded-xl bg-white px-4 py-6 text-sm ring-1 ring-[#d3e2f0]">Nenhum aluno cadastrado.</p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {alunos?.map((aluno) => (
          <article key={aluno.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#d3e2f0]">
            <div className="flex gap-3">
              {aluno.foto ? (
                <img src={aluno.foto} alt="" className="h-16 w-16 rounded-xl object-cover" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#e7f1fa] font-semibold text-[#026bbf]">
                  {aluno.nome.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{aluno.nome}</h2>
                <p className="text-sm text-[#3e5a73]">
                  {aluno.periodo}º período · {MODULOS[aluno.periodo]}
                </p>
                <p className="text-sm text-[#3e5a73]">
                  {hoje ? `${idadePorExtenso(calcularIdade(aluno.nascimento, hoje))} · ` : ""}
                  {aluno.matricula}
                </p>
              </div>
            </div>
            <div className="mt-3">
              {aluno.temBiometria ? (
                <Badge>Biometria cadastrada</Badge>
              ) : (
                <Badge variant="secondary">Biometria pendente</Badge>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button asChild variant="outline" className="h-10">
                <Link href={`/acompanhamento?aluno=${aluno.id}`}>Acompanhamento</Link>
              </Button>
              <Button type="button" className="h-10" onClick={() => setBiometria(aluno)}>
                <Camera />
                {aluno.temBiometria ? "Atualizar rosto" : "Cadastrar rosto"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10"
                onClick={() => {
                  setEdicao(aluno)
                  setEdicaoForm({
                    nome: aluno.nome,
                    matricula: aluno.matricula,
                    email: aluno.email,
                    nascimento: aluno.nascimento,
                    periodo: String(aluno.periodo),
                  })
                }}
              >
                Editar
              </Button>
              <Button type="button" variant="destructive" className="h-10" onClick={() => setExclusao(aluno)}>
                <Trash2 />
                Excluir
              </Button>
            </div>
          </article>
        ))}
      </div>

      <Dialog open={Boolean(edicao)} onOpenChange={(aberto) => !aberto && setEdicao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar aluno</DialogTitle>
            <DialogDescription>O período define qual aula da grade aparece no check-in.</DialogDescription>
          </DialogHeader>
          <form id="editar-aluno" onSubmit={salvarEdicao} className="grid gap-3">
            <Campo prefixo="editar" rotulo="Nome completo" valor={edicaoForm.nome} onChange={(nome) => setEdicaoForm({ ...edicaoForm, nome })} />
            <Campo prefixo="editar" rotulo="Matrícula" valor={edicaoForm.matricula} onChange={(matricula) => setEdicaoForm({ ...edicaoForm, matricula })} />
            <Campo prefixo="editar" rotulo="E-mail" tipo="email" valor={edicaoForm.email} onChange={(email) => setEdicaoForm({ ...edicaoForm, email })} />
            <Campo prefixo="editar" rotulo="Nascimento" tipo="date" valor={edicaoForm.nascimento} onChange={(nascimento) => setEdicaoForm({ ...edicaoForm, nascimento })} />
            <PeriodoSelect valor={edicaoForm.periodo} onChange={(periodo) => setEdicaoForm({ ...edicaoForm, periodo })} />
          </form>
          <DialogFooter>
            <Button type="submit" form="editar-aluno" className="h-11" disabled={salvando}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(exclusao)} onOpenChange={(aberto) => !aberto && setExclusao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir {exclusao?.nome}?</DialogTitle>
            <DialogDescription>
              A biometria, as presenças e as notas deste aluno também saem da base da instituição.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setExclusao(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={() => void confirmarExclusao()}>
              Excluir aluno
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DialogBiometria
        aluno={biometria}
        onClose={() => setBiometria(null)}
        onSalvo={async () => {
          setBiometria(null)
          toast.success("Biometria facial salva.")
          await carregar()
        }}
      />
    </div>
  )
}

function Campo({
  rotulo,
  valor,
  onChange,
  tipo = "text",
  prefixo = "novo",
}: {
  rotulo: string
  valor: string
  onChange: (valor: string) => void
  tipo?: string
  prefixo?: string
}) {
  const id = `${prefixo}-${rotulo.toLowerCase().replace(/\s+/g, "-")}`
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} type={tipo} value={valor} onChange={(evento) => onChange(evento.target.value)} required className="h-11" />
    </div>
  )
}

function PeriodoSelect({ valor, onChange }: { valor: string; onChange: (valor: string) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label>Período que está cursando</Label>
      <Select value={valor} onValueChange={onChange}>
        <SelectTrigger className="h-11 w-full">
          <SelectValue placeholder="Período" />
        </SelectTrigger>
        <SelectContent>
          {PERIODOS.map((periodo) => (
            <SelectItem key={periodo} value={String(periodo)}>
              {periodo}º período — {MODULOS[periodo as Periodo]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function DialogBiometria({
  aluno,
  onClose,
  onSalvo,
}: {
  aluno: AlunoPublico | null
  onClose: () => void
  onSalvo: () => Promise<void>
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const fluxoRef = useRef<MediaStream | null>(null)
  const apiRef = useRef<FaceApi | null>(null)
  const arquivoRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState("A câmera abre ao iniciar a captura.")
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    if (!aluno) return
    let cancelado = false
    carregarModelos()
      .then((faceapi) => {
        if (!cancelado) apiRef.current = faceapi
      })
      .catch(() => {
        if (!cancelado) setStatus("Não foi possível carregar a biometria.")
      })
    return () => {
      cancelado = true
      fluxoRef.current?.getTracks().forEach((trilha) => trilha.stop())
      fluxoRef.current = null
    }
  }, [aluno])

  async function garantirCamera() {
    if (fluxoRef.current && videoRef.current) return videoRef.current
    const fluxo = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 640 } },
    })
    fluxoRef.current = fluxo
    if (!videoRef.current) throw new Error("Câmera indisponível.")
    videoRef.current.srcObject = fluxo
    await videoRef.current.play()
    return videoRef.current
  }

  async function capturar() {
    const faceapi = apiRef.current
    if (!aluno || !faceapi) {
      setStatus("Aguarde o carregamento da biometria.")
      return
    }
    setOcupado(true)
    try {
      const video = await garantirCamera()
      const amostras = []
      let foto: string | null = null
      for (let indice = 0; indice < 3; indice += 1) {
        setStatus(`Capturando amostra ${indice + 1} de 3. Olhe de frente.`)
        const rosto = await esperarUmRosto(faceapi, video)
        amostras.push(rosto.descriptor)
        if (indice === 1) foto = fotoQuadrada(video, video.videoWidth, video.videoHeight)
        await esperar(400)
      }
      if (!foto) throw new Error("Não foi possível gerar a foto.")
      await api(`/api/alunos/${aluno.id}/biometria`, {
        method: "PUT",
        body: JSON.stringify({ descritor: mediaDasAmostras(amostras), foto }),
      })
      await onSalvo()
    } catch (falha) {
      setStatus(falha instanceof Error ? falha.message : "A captura falhou.")
    } finally {
      setOcupado(false)
    }
  }

  async function enviarArquivo(arquivo: File) {
    const faceapi = apiRef.current
    if (!aluno || !faceapi) return
    setOcupado(true)
    try {
      const imagem = await carregarImagem(arquivo)
      const rostos = await lerRostos(faceapi, imagem)
      if (rostos.length !== 1) {
        setStatus(rostos.length === 0 ? "Nenhum rosto encontrado na foto." : "Envie uma foto com apenas um rosto.")
        return
      }
      const foto = fotoQuadrada(imagem, imagem.naturalWidth, imagem.naturalHeight)
      if (!foto) throw new Error("Não foi possível gerar a foto.")
      await api(`/api/alunos/${aluno.id}/biometria`, {
        method: "PUT",
        body: JSON.stringify({ descritor: descritorDeDeteccao(rostos[0].descriptor), foto }),
      })
      await onSalvo()
    } catch (falha) {
      setStatus(falha instanceof Error ? falha.message : "Não foi possível usar a foto.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Dialog open={Boolean(aluno)} onOpenChange={(aberto) => !aberto && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Biometria de {aluno?.nome}</DialogTitle>
          <DialogDescription>
            Três amostras da câmera, ou uma foto com um único rosto. A imagem fica só neste sistema.
          </DialogDescription>
        </DialogHeader>
        <video ref={videoRef} playsInline muted className="aspect-video w-full rounded-xl bg-[#01304f] object-cover" />
        <p className="text-sm text-[#3e5a73]" role="status">
          {status}
        </p>
        <DialogFooter>
          <Button type="button" variant="outline" className="h-11" disabled={ocupado} onClick={() => arquivoRef.current?.click()}>
            Enviar foto
          </Button>
          <Button type="button" className="h-11" disabled={ocupado} onClick={() => void capturar()}>
            {ocupado ? "Capturando…" : "Capturar pela câmera"}
          </Button>
          <input
            ref={arquivoRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(evento) => {
              const arquivo = evento.target.files?.[0]
              evento.target.value = ""
              if (arquivo) void enviarArquivo(arquivo)
            }}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

async function esperarUmRosto(faceapi: FaceApi, video: HTMLVideoElement) {
  const limite = Date.now() + 8000
  while (Date.now() < limite) {
    const rostos = await lerRostos(faceapi, video)
    if (rostos.length === 1) return rostos[0]
    await esperar(250)
  }
  throw new Error("Não encontrei um único rosto estável. Melhore a luz e tente de novo.")
}

function esperar(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

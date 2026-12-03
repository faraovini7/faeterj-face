"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Camera, ImagePlus } from "lucide-react"
import { CartaoCheckin, type CartaoDados } from "@/components/cartao-checkin"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { calcularIdade } from "@/lib/idade"
import { resolverCheckin } from "@/lib/grade"
import type { AlunoPublico, ResultadoGrade } from "@/lib/tipos"
import { carregarModelos, type FaceApi } from "@/reconhecimento/modelos"
import { carregarImagem, descritorDeDeteccao, lerRostos } from "@/reconhecimento/ler-rosto"

type RelogioApi = {
  hora: string
  dia: string
  dataFormatada: string
}

type CheckinOk = {
  aluno: CartaoDados["aluno"] & { temBiometria: boolean }
  grade: ResultadoGrade
  mensagem: string
  distancia: number
  jaRegistrada: boolean
  relogio: { hora: string }
  presenca: { hora: string } | null
}

const DURACAO_LEITURA_MS = 2300

type CaixaLeitura = {
  esquerda: number
  topo: number
  largura: number
  altura: number
}

const EXEMPLO: CartaoDados = {
  aluno: {
    nome: "Lucas Henrique Dias",
    matricula: "20251002",
    periodo: 1,
    foto: null,
    idade: calcularIdade("2006-11-02", "2026-10-26"),
  },
  grade: resolverCheckin(1, { diaSemana: 2, data: "2026-10-27", hora: "19:16", minutos: 19 * 60 + 16 }),
  mensagem: "",
  biometria: "Cartão ilustrativo de uma terça-feira às 19:16. Não é uma leitura da câmera.",
  horaEntrada: "19:16",
}

EXEMPLO.mensagem = EXEMPLO.grade.mensagem

export function CheckinPainel() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fluxoRef = useRef<MediaStream | null>(null)
  const apiRef = useRef<FaceApi | null>(null)
  const enviando = useRef(false)
  const bloqueio = useRef(0)
  const amostras = useRef(0)
  const arquivoRef = useRef<HTMLInputElement>(null)
  const confirmarRef = useRef<(descritor: number[], caixa: CaixaLeitura | null) => Promise<void>>(async () => {})
  const vivo = useRef(true)

  const [modelos, setModelos] = useState<"carregando" | "pronto" | "erro">("carregando")
  const [camera, setCamera] = useState<"pedindo" | "ativa" | "negada">("pedindo")
  const [status, setStatus] = useState("Preparando a biometria facial…")
  const [erro, setErro] = useState<string | null>(null)
  const [relogio, setRelogio] = useState<RelogioApi | null>(null)
  const [cartao, setCartao] = useState<CartaoDados | null>(null)
  const [semBiometria, setSemBiometria] = useState(false)
  const [exemploAberto, setExemploAberto] = useState(false)
  const [leitura, setLeitura] = useState<CaixaLeitura | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  useEffect(() => {
    if (!preview) return
    return () => URL.revokeObjectURL(preview)
  }, [preview])

  useEffect(() => {
    let ativo = true
    carregarModelos()
      .then((faceapi) => {
        if (!ativo) return
        apiRef.current = faceapi
        setModelos("pronto")
        setStatus("Biometria pronta. Posicione o rosto na câmera.")
      })
      .catch(() => {
        if (!ativo) return
        setModelos("erro")
        setStatus("Não foi possível carregar os modelos de biometria.")
      })
    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    let ativo = true
    const atualizar = () => {
      api<RelogioApi>("/api/relogio")
        .then((dados) => {
          if (ativo) setRelogio(dados)
        })
        .catch(() => {
          if (ativo) setRelogio(null)
        })
    }
    atualizar()
    const timer = window.setInterval(atualizar, 30000)
    return () => {
      ativo = false
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    api<{ alunos: AlunoPublico[] }>("/api/alunos")
      .then((dados) => setSemBiometria(dados.alunos.every((aluno) => !aluno.temBiometria)))
      .catch(() => setSemBiometria(false))
  }, [])

  useEffect(() => {
    let cancelado = false
    async function ligar() {
      try {
        const fluxo = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        })
        if (cancelado) {
          fluxo.getTracks().forEach((trilha) => trilha.stop())
          return
        }
        fluxoRef.current = fluxo
        if (videoRef.current) {
          videoRef.current.srcObject = fluxo
          await videoRef.current.play()
        }
        setCamera("ativa")
      } catch (falha) {
        if (cancelado) return
        setCamera("negada")
        const nome = falha instanceof DOMException ? falha.name : ""
        setStatus(
          nome === "NotFoundError"
            ? "Nenhuma câmera foi encontrada. Envie uma foto do rosto."
            : "A câmera está bloqueada. Libere o acesso ou envie uma foto do rosto.",
        )
      }
    }
    ligar()
    return () => {
      cancelado = true
      fluxoRef.current?.getTracks().forEach((trilha) => trilha.stop())
    }
  }, [])

  useEffect(() => {
    if (modelos !== "pronto" || camera !== "ativa") return
    let parado = false
    let timer = 0

    const ler = async () => {
      if (parado) return
      const video = videoRef.current
      const faceapi = apiRef.current
      if (video && faceapi && video.readyState >= 2 && !enviando.current && Date.now() >= bloqueio.current) {
        try {
          const rostos = await lerRostos(faceapi, video)
          const canvas = canvasRef.current
          if (canvas) desenharRostos(video, canvas, rostos)
          if (rostos.length === 0) {
            amostras.current = 0
            setStatus("Aguardando um rosto para a biometria.")
          } else if (rostos.length > 1) {
            amostras.current = 0
            setStatus("Há mais de um rosto no quadro. O check-in é de um aluno por vez.")
          } else {
            amostras.current += 1
            setStatus(amostras.current >= 2 ? "Varredura biométrica em andamento…" : "Rosto encontrado. Iniciando a leitura…")
            const caixa = caixaNaTela(video, rostos[0].detection.box)
            if (amostras.current >= 2) {
              amostras.current = 0
              await confirmarRef.current(descritorDeDeteccao(rostos[0].descriptor), caixa)
            }
          }
        } catch {
          setStatus("A leitura do rosto falhou. Mantenha o rosto iluminado e de frente.")
        }
      }
      if (!parado) timer = window.setTimeout(ler, 800)
    }

    timer = window.setTimeout(ler, 500)
    return () => {
      parado = true
      window.clearTimeout(timer)
    }
  }, [modelos, camera])

  async function confirmarDepoisDaLeitura(descritor: number[], caixa: CaixaLeitura | null) {
    if (enviando.current || Date.now() < bloqueio.current) return
    enviando.current = true
    setErro(null)
    setCartao(null)
    const video = videoRef.current
    const quadro = video?.parentElement
    const tela =
      caixa ??
      (quadro && quadro.clientWidth > 0
        ? { esquerda: 0, topo: 0, largura: quadro.clientWidth, altura: quadro.clientHeight }
        : null)
    if (video && canvasRef.current) desenharRostos(video, canvasRef.current, [])
    setLeitura(tela)
    setStatus("Varredura biométrica em andamento…")
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    await esperar(reduzido ? 400 : DURACAO_LEITURA_MS)
    if (!vivo.current) {
      enviando.current = false
      return
    }
    setStatus("Confirmando o check-in…")
    try {
      const dados = await api<CheckinOk>("/api/checkin", {
        method: "POST",
        body: JSON.stringify({ descritor }),
      })
      if (!vivo.current) return
      setCartao({
        aluno: dados.aluno,
        grade: dados.grade,
        mensagem: dados.mensagem,
        biometria: "Identidade confirmada pela biometria facial.",
        horaEntrada: dados.presenca?.hora ?? dados.relogio.hora,
      })
      setErro(null)
      setStatus(statusDoCheckin(dados))
      bloqueio.current = Date.now() + 8000
    } catch (falha) {
      if (!vivo.current) return
      const mensagem = falha instanceof Error ? falha.message : "Não foi possível registrar o check-in."
      setErro(mensagem)
      setStatus(mensagem)
      bloqueio.current = Date.now() + 2500
    } finally {
      if (vivo.current) {
        setLeitura(null)
        setPreview(null)
      }
      enviando.current = false
    }
  }

  useEffect(() => {
    confirmarRef.current = confirmarDepoisDaLeitura
  })

  async function enviarFoto(arquivo: File) {
    const faceapi = apiRef.current
    if (!faceapi) {
      setErro("Os modelos de biometria ainda estão carregando.")
      return
    }
    const url = URL.createObjectURL(arquivo)
    setPreview(url)
    try {
      const imagem = await carregarImagem(arquivo)
      const rostos = await lerRostos(faceapi, imagem)
      if (rostos.length !== 1) {
        setPreview(null)
        setErro(rostos.length === 0 ? "Nenhum rosto foi encontrado na foto." : "A foto precisa ter apenas um rosto.")
        return
      }
      const quadro = videoRef.current?.parentElement
      const caixa = quadro
        ? caixaNaTela(
            { videoWidth: imagem.naturalWidth, videoHeight: imagem.naturalHeight, clientWidth: quadro.clientWidth, clientHeight: quadro.clientHeight },
            rostos[0].detection.box,
          )
        : null
      await confirmarDepoisDaLeitura(descritorDeDeteccao(rostos[0].descriptor), caixa)
    } catch {
      setPreview(null)
      setErro("Não foi possível ler a foto enviada.")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold tracking-wide text-[#026bbf] uppercase">Check-in acadêmico</p>
          <h1 className="mt-1 text-3xl font-semibold">Biometria na entrada da aula</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#3e5a73]">
            O rosto identifica o aluno. O cartão mostra o nome, a idade, a turma, o horário, a sala e o nome do
            professor. Se a leitura passar do início da aula, o aviso de atraso aparece no cartão.
          </p>
        </div>
        <div className="rounded-2xl bg-[#01304f] px-4 py-3 text-white">
          <p className="text-xs tracking-wide text-[#8ec8f5] uppercase">Horário de Barra Mansa</p>
          <p className="text-2xl font-semibold">{relogio?.hora ?? "--:--"}</p>
          <p className="text-sm text-white/80">
            {relogio ? `${relogio.dia}, ${relogio.dataFormatada}` : "Sincronizando o relógio…"}
          </p>
        </div>
      </div>

      {semBiometria ? (
        <p className="rounded-xl border border-[#c5d7e8] bg-white px-4 py-3 text-sm">
          Nenhum rosto foi cadastrado ainda.{" "}
          <Link href="/alunos" className="font-semibold text-[#026bbf] underline-offset-4 hover:underline">
            Cadastre a biometria do aluno
          </Link>{" "}
          antes do check-in.
        </p>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-[#d3e2f0]">
          <div className="flex items-center justify-between bg-[#01304f] px-4 py-3 text-white">
            <p className="text-sm font-semibold">Câmera</p>
            <p className="text-xs text-white/75">
              {leitura ? "Lendo o rosto" : camera === "ativa" ? "Ao vivo" : "Sem câmera"}
            </p>
          </div>
          <div className="relative aspect-[4/3] bg-[#01304f]">
            <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full object-cover" />
            {preview ? <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
            <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
            {leitura ? <MolduraLeitura caixa={leitura} /> : null}
            {camera !== "ativa" && !preview ? (
              <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white">
                {status}
              </div>
            ) : null}
          </div>
          <div className="space-y-3 p-4">
            <p className="text-sm leading-6" role="status">
              {modelos === "carregando" ? "Carregando os modelos de biometria…" : status}
            </p>
            {erro ? <p className="text-sm font-medium text-[#9f2d2d]">{erro}</p> : null}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="button" className="h-11" onClick={() => arquivoRef.current?.click()} disabled={modelos !== "pronto"}>
                <ImagePlus />
                Enviar foto do rosto
              </Button>
              <Button type="button" variant="outline" className="h-11" onClick={() => setExemploAberto((valor) => !valor)}>
                <Camera />
                {exemploAberto ? "Ocultar exemplo" : "Ver exemplo de atraso"}
              </Button>
              <input
                ref={arquivoRef}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(evento) => {
                  const arquivo = evento.target.files?.[0]
                  evento.target.value = ""
                  if (arquivo) void enviarFoto(arquivo)
                }}
              />
            </div>
          </div>
        </section>

        <div className="space-y-4">
          {cartao ? (
            <CartaoCheckin dados={cartao} />
          ) : (
            <section className="rounded-2xl border border-dashed border-[#026bbf] bg-white px-5 py-8">
              <h2 className="text-lg font-semibold">O cartão aparece aqui</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-[#3e5a73]">
                <li>A varredura aparece no rosto e o cartão só entra depois da leitura</li>
                <li>Nome do aluno reconhecido pela biometria</li>
                <li>Idade calculada pela data de nascimento</li>
                <li>Turma, com o período e o módulo</li>
                <li>Horário da entrada e da aula</li>
                <li>Sala e nome do professor</li>
                <li>Aviso de atraso quando a entrada passa do início da aula</li>
              </ul>
            </section>
          )}
          {exemploAberto ? <CartaoCheckin dados={EXEMPLO} exemplo /> : null}
        </div>
      </div>
    </div>
  )
}

function esperar(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function caixaNaTela(
  origem: { videoWidth: number; videoHeight: number; clientWidth: number; clientHeight: number },
  box: { x: number; y: number; width: number; height: number },
): CaixaLeitura | null {
  const { videoWidth, videoHeight, clientWidth, clientHeight } = origem
  if (videoWidth === 0 || videoHeight === 0 || clientWidth === 0 || clientHeight === 0) return null
  const escala = Math.max(clientWidth / videoWidth, clientHeight / videoHeight)
  const deslocX = (clientWidth - videoWidth * escala) / 2
  const deslocY = (clientHeight - videoHeight * escala) / 2
  return {
    esquerda: box.x * escala + deslocX,
    topo: box.y * escala + deslocY,
    largura: box.width * escala,
    altura: box.height * escala,
  }
}

function MolduraLeitura({ caixa }: { caixa: CaixaLeitura }) {
  return (
    <div
      data-testid="leitura-biometrica"
      className="pointer-events-none absolute z-10 overflow-hidden"
      style={{ left: caixa.esquerda, top: caixa.topo, width: caixa.largura, height: caixa.altura }}
    >
      <div className="facecheck-brilho absolute inset-0 opacity-90 mix-blend-screen" />
      <div className="absolute inset-0 overflow-hidden">
        <div className="facecheck-varredura absolute inset-x-0 h-[18%] mix-blend-screen" />
      </div>
      <span className="absolute top-0 left-0 h-6 w-6 border-t-[3px] border-l-[3px] border-[#9eebff]" />
      <span className="absolute top-0 right-0 h-6 w-6 border-t-[3px] border-r-[3px] border-[#9eebff]" />
      <span className="absolute bottom-0 left-0 h-6 w-6 border-b-[3px] border-l-[3px] border-[#9eebff]" />
      <span className="absolute right-0 bottom-0 h-6 w-6 border-r-[3px] border-b-[3px] border-[#9eebff]" />
    </div>
  )
}

function statusDoCheckin(dados: CheckinOk) {
  if (dados.jaRegistrada) return "Esta presença já estava registrada."
  if (!dados.grade.registraPresenca) return dados.mensagem
  if (dados.grade.situacao === "atraso") return "Check-in registrado com atraso."
  return "Check-in registrado no horário."
}

function desenharRostos(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  rostos: { detection: { box: { x: number; y: number; width: number; height: number } } }[],
) {
  const contexto = canvas.getContext("2d")
  const largura = video.clientWidth
  const altura = video.clientHeight
  if (!contexto || largura === 0 || altura === 0 || video.videoWidth === 0 || video.videoHeight === 0) return
  if (canvas.width !== largura) canvas.width = largura
  if (canvas.height !== altura) canvas.height = altura
  contexto.clearRect(0, 0, largura, altura)
  const escala = Math.max(largura / video.videoWidth, altura / video.videoHeight)
  const deslocX = (largura - video.videoWidth * escala) / 2
  const deslocY = (altura - video.videoHeight * escala) / 2
  contexto.strokeStyle = "#7ec8ff"
  contexto.lineWidth = 3
  for (const rosto of rostos) {
    const caixa = rosto.detection.box
    contexto.strokeRect(
      caixa.x * escala + deslocX,
      caixa.y * escala + deslocY,
      caixa.width * escala,
      caixa.height * escala,
    )
  }
}


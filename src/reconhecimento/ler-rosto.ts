import { mediaDescritores } from "@/lib/biometria/comparar"
import { opcoesDetector, type FaceApi } from "./modelos"

type Entrada = HTMLVideoElement | HTMLImageElement

export async function lerRostos(faceapi: FaceApi, entrada: Entrada) {
  return faceapi
    .detectAllFaces(entrada, opcoesDetector(faceapi))
    .withFaceLandmarks()
    .withFaceDescriptors()
}

export function descritorDeDeteccao(descritor: Float32Array) {
  return Array.from(descritor)
}

export function mediaDasAmostras(amostras: Float32Array[]) {
  return mediaDescritores(amostras.map((amostra) => Array.from(amostra)))
}

export function fotoQuadrada(origem: CanvasImageSource, largura: number, altura: number) {
  const canvas = document.createElement("canvas")
  const lado = 240
  canvas.width = lado
  canvas.height = lado
  const contexto = canvas.getContext("2d")
  if (!contexto) return null
  const recorte = Math.min(largura, altura)
  const x = (largura - recorte) / 2
  const y = (altura - recorte) / 2
  contexto.drawImage(origem, x, y, recorte, recorte, 0, 0, lado, lado)
  return canvas.toDataURL("image/jpeg", 0.85)
}

export function carregarImagem(arquivo: File) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(arquivo)
    const imagem = new Image()
    imagem.onload = () => {
      URL.revokeObjectURL(url)
      resolve(imagem)
    }
    imagem.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Não foi possível abrir a imagem."))
    }
    imagem.src = url
  })
}

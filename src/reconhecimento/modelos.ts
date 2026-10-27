export type FaceApi = typeof import("@vladmandic/face-api")

let carregamento: Promise<FaceApi> | null = null

export function carregarModelos() {
  if (!carregamento) {
    carregamento = (async () => {
      const faceapi = await import("@vladmandic/face-api")
      const uri = "/models"
      await faceapi.nets.tinyFaceDetector.loadFromUri(uri)
      await faceapi.nets.faceLandmark68Net.loadFromUri(uri)
      await faceapi.nets.faceRecognitionNet.loadFromUri(uri)
      return faceapi
    })().catch((erro) => {
      carregamento = null
      throw erro
    })
  }
  return carregamento
}

export function opcoesDetector(faceapi: FaceApi) {
  return new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 })
}

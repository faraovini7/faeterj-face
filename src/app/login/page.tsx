import type { Metadata } from "next"
import { LoginPainel } from "@/components/login-painel"

export const metadata: Metadata = {
  title: "Entrar · FaceCheck",
  description: "Login e senha para entrar no FaceCheck da FAETERJ Barra Mansa.",
}

export default function LoginPage() {
  return <LoginPainel />
}

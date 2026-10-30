import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { COOKIE_SESSAO, lerSessao } from "@/lib/sessao"

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === "/api/login") return NextResponse.next()

  const sessao = await lerSessao(request.cookies.get(COOKIE_SESSAO)?.value)
  if (pathname === "/login") {
    if (sessao) return NextResponse.redirect(new URL("/", request.url))
    return NextResponse.next()
  }
  if (sessao) return NextResponse.next()
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ erro: "Faça login para continuar." }, { status: 401 })
  }
  return NextResponse.redirect(new URL("/login", request.url))
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|models/|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)"],
}

"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import { CalendarDays, ClipboardCheck, GraduationCap, House, LineChart, ScanFace, Users, type LucideIcon } from "lucide-react"
import { DetalhesCantos } from "@/components/detalhes-cantos"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

const MARCAS_FUNDO: { top: string; left: string; tamanho: string; opacidade: number; giro: number }[] = [
  { top: "12%", left: "7%", tamanho: "3.25rem", opacidade: 0.34, giro: -16 },
  { top: "24%", left: "22%", tamanho: "2.1rem", opacidade: 0.24, giro: 10 },
  { top: "9%", left: "40%", tamanho: "2.3rem", opacidade: 0.22, giro: -6 },
  { top: "16%", left: "70%", tamanho: "2.5rem", opacidade: 0.26, giro: 12 },
  { top: "28%", left: "84%", tamanho: "2.15rem", opacidade: 0.24, giro: -12 },
  { top: "44%", left: "6%", tamanho: "2.2rem", opacidade: 0.26, giro: 18 },
  { top: "62%", left: "14%", tamanho: "3.1rem", opacidade: 0.32, giro: -8 },
  { top: "84%", left: "26%", tamanho: "2rem", opacidade: 0.22, giro: 6 },
  { top: "78%", left: "58%", tamanho: "2.4rem", opacidade: 0.24, giro: -4 },
  { top: "86%", left: "78%", tamanho: "2.7rem", opacidade: 0.28, giro: 10 },
  { top: "58%", left: "80%", tamanho: "2rem", opacidade: 0.22, giro: -14 },
  { top: "40%", left: "76%", tamanho: "1.7rem", opacidade: 0.2, giro: 8 },
]

function FundoFaeterj() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {MARCAS_FUNDO.map((marca) => (
        <img
          key={`${marca.top}-${marca.left}`}
          src="/logo-faeterj.png"
          alt=""
          className="absolute max-w-none"
          style={{
            top: marca.top,
            left: marca.left,
            width: marca.tamanho,
            opacity: marca.opacidade,
            transform: `translate(-50%, -50%) rotate(${marca.giro}deg)`,
          }}
        />
      ))}
    </div>
  )
}

const LINKS: { href: string; rotulo: string; Icone: LucideIcon }[] = [
  { href: "/", rotulo: "Início", Icone: House },
  { href: "/checkin", rotulo: "Check-in", Icone: ScanFace },
  { href: "/alunos", rotulo: "Alunos", Icone: Users },
  { href: "/professores", rotulo: "Professores", Icone: GraduationCap },
  { href: "/grade", rotulo: "Grade", Icone: CalendarDays },
  { href: "/presencas", rotulo: "Presenças", Icone: ClipboardCheck },
  { href: "/acompanhamento", rotulo: "Acompanhamento", Icone: LineChart },
]

function ativo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const inicio = pathname === "/"
  const login = pathname === "/login"
  const [saindo, setSaindo] = useState(false)

  async function sair() {
    setSaindo(true)
    try {
      await api("/api/sair", { method: "POST", body: "{}" })
    } catch {
      setSaindo(false)
      return
    }
    window.location.assign("/login")
  }

  if (login) {
    return (
      <div className="relative flex min-h-svh flex-col bg-[#f1f5f9] text-[#01304f]">
        <DetalhesCantos />
        <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">{children}</main>
      </div>
    )
  }

  return (
    <div className={cn("flex min-h-full flex-col bg-[#f1f5f9] text-[#01304f]", inicio && "h-svh overflow-hidden")}>
      <header className="relative z-30 bg-[#01304f] text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/login" className="flex min-w-0 items-center gap-3">
            <img
              src="/logo-faeterj.png"
              alt="FAETERJ"
              className="h-12 w-12 object-contain sm:h-14 sm:w-14"
            />
            <span className="min-w-0">
              <span className="block text-xs font-semibold tracking-[0.16em] text-[#8ec8f5] uppercase">
                FAETERJ Barra Mansa
              </span>
              <span className="block truncate text-lg font-semibold">Reconhecimento facial</span>
            </span>
          </Link>
          <Button
            type="button"
            variant="outline"
            className="ml-auto border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={sair}
            disabled={saindo}
          >
            Sair
          </Button>
        </div>
      </header>
      {inicio ? null : <DetalhesCantos className="fixed top-[4.5rem] right-0 bottom-0 left-0 z-0 sm:top-20" />}
      <main
        className={cn(
          "relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 sm:py-8 sm:pr-28 sm:pb-8",
          inicio &&
            "relative flex min-h-0 max-w-none flex-1 items-center justify-center overflow-hidden px-4 py-2 pb-24 sm:px-6 sm:py-4 sm:pr-28 sm:pb-4",
        )}
      >
        {inicio ? <DetalhesCantos /> : null}
        {inicio ? <FundoFaeterj /> : null}
        {inicio ? <div className="relative z-10 w-full">{children}</div> : children}
      </main>
      <nav
        aria-label="Páginas"
        className="fixed z-40 flex gap-2 max-sm:inset-x-2 max-sm:bottom-2 max-sm:flex-row max-sm:overflow-x-auto max-sm:pb-1 sm:top-20 sm:right-4 sm:bottom-4 sm:max-h-[calc(100vh-6rem)] sm:flex-col sm:justify-center sm:overflow-y-auto"
      >
        {LINKS.map((link) => {
          const atual = ativo(pathname, link.href)
          const Icone = link.Icone
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={atual ? "page" : undefined}
              className={cn(
                "flex w-[4.5rem] shrink-0 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-center shadow-lg ring-1 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#026bbf]",
                atual
                  ? "bg-[#026bbf] text-white ring-[#026bbf]"
                  : "bg-white text-[#01304f] ring-[#d3e2f0] hover:bg-[#e7f1fa]",
              )}
            >
              <span className="flex items-center gap-1">
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-xl",
                    atual ? "bg-white/15" : "bg-[#e7f1fa]",
                  )}
                >
                  <Icone className="size-5" aria-hidden />
                </span>
                <img
                  src="/logo-faeterj.png"
                  alt=""
                  className="size-7 rounded-xl bg-white object-contain p-0.5"
                />
              </span>
              <span className="text-[10px] leading-tight font-semibold">{link.rotulo}</span>
            </Link>
          )
        })}
      </nav>
      {inicio ? null : (
      <footer className="relative z-10 border-t border-[#d3e2f0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 pb-24 text-sm text-[#3e5a73] sm:px-6 sm:pr-28 sm:pb-4">
          <p className="font-semibold text-[#01304f]">Faculdade de Educação Tecnológica de Barra Mansa</p>
          <p>Sistemas para Internet · turno noturno · Rua Três, S/N, Barbará — Barra Mansa/RJ</p>
        </div>
      </footer>
      )}
    </div>
  )
}

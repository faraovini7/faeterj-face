"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", rotulo: "Início" },
  { href: "/checkin", rotulo: "Check-in" },
  { href: "/alunos", rotulo: "Alunos" },
  { href: "/grade", rotulo: "Grade" },
  { href: "/presencas", rotulo: "Presenças" },
  { href: "/acompanhamento", rotulo: "Acompanhamento" },
]

function ativo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const inicio = pathname === "/"
  const [aberto, setAberto] = useState(false)

  const navegacao = (noMenu = false) =>
    LINKS.map((link) => (
      <Link
        key={link.href}
        href={link.href}
        onClick={() => setAberto(false)}
        className={cn(
          "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
          noMenu && "text-base",
          ativo(pathname, link.href)
            ? "bg-white text-[#01304f]"
            : "text-white/90 hover:bg-white/10",
        )}
      >
        {link.rotulo}
      </Link>
    ))

  return (
    <div className="flex min-h-full flex-col bg-[#f1f5f9] text-[#01304f]">
      <header className="bg-[#01304f] text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <img
              src="/logo-facecheck.jpg"
              alt="FaceCheck"
              className="h-12 w-12 rounded-lg bg-black object-cover sm:h-14 sm:w-14"
            />
            <span className="min-w-0">
              <span className="block text-xs font-semibold tracking-[0.16em] text-[#8ec8f5] uppercase">
                FAETERJ Barra Mansa
              </span>
              <span className="block truncate text-lg font-semibold">Reconhecimento facial</span>
            </span>
          </Link>
          <nav className="ml-auto hidden items-center gap-1 md:flex">{navegacao()}</nav>
          <Sheet open={aberto} onOpenChange={setAberto}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="ml-auto border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white md:hidden"
                aria-label="Abrir menu"
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-[#01304f] text-white">
              <SheetHeader>
                <SheetTitle className="text-white">FaceCheck</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-2 px-4">{navegacao(true)}</nav>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main
        className={cn(
          "mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8",
          inicio && "flex max-w-none items-center justify-center px-6 py-10",
        )}
      >
        {children}
      </main>
      {inicio ? null : (
      <footer className="border-t border-[#d3e2f0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-sm text-[#3e5a73] sm:px-6">
          <p className="font-semibold text-[#01304f]">Faculdade de Educação Tecnológica de Barra Mansa</p>
          <p>Sistemas para Internet · turno noturno · Rua Três, S/N, Barbará — Barra Mansa/RJ</p>
        </div>
      </footer>
      )}
    </div>
  )
}

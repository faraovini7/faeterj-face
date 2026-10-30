import { cn } from "@/lib/utils"

function Trilhas() {
  return (
    <svg viewBox="0 0 260 210" className="h-36 w-44 text-[#1f8fd6] sm:h-52 sm:w-64" fill="none" aria-hidden="true">
      <path d="M0 36H78V14" stroke="currentColor" strokeWidth="2.4" opacity="0.55" />
      <path d="M0 78H46V124H132" stroke="currentColor" strokeWidth="2.2" opacity="0.45" />
      <path d="M22 0V52H104V86" stroke="currentColor" strokeWidth="1.8" opacity="0.4" />
      <path d="M118 14H168" stroke="currentColor" strokeWidth="1.6" opacity="0.35" />
      <circle cx="78" cy="14" r="4" fill="currentColor" opacity="0.6" />
      <circle cx="132" cy="124" r="3.5" fill="currentColor" opacity="0.5" />
      <circle cx="104" cy="86" r="3" fill="currentColor" opacity="0.45" />
      <circle cx="168" cy="14" r="2.5" stroke="currentColor" strokeWidth="1.4" opacity="0.4" />
      <rect x="146" y="48" width="8" height="8" fill="currentColor" opacity="0.32" />
      <rect x="188" y="92" width="6" height="6" fill="currentColor" opacity="0.28" />
      <rect x="64" y="156" width="7" height="7" fill="currentColor" opacity="0.24" />
      <rect x="210" y="28" width="5" height="5" fill="currentColor" opacity="0.22" />
    </svg>
  )
}

function Aneis() {
  return (
    <svg viewBox="0 0 240 240" className="h-40 w-40 text-[#1f8fd6] sm:h-56 sm:w-56" fill="none" aria-hidden="true">
      <circle cx="8" cy="232" r="92" stroke="currentColor" strokeWidth="2" opacity="0.38" />
      <circle cx="8" cy="232" r="128" stroke="currentColor" strokeWidth="1.6" opacity="0.3" />
      <circle cx="8" cy="232" r="162" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 9" opacity="0.34" />
      <circle cx="8" cy="232" r="74" stroke="currentColor" strokeWidth="7" strokeDasharray="16 28" opacity="0.22" />
      <rect x="108" y="168" width="7" height="7" fill="currentColor" opacity="0.28" />
      <rect x="150" y="124" width="5" height="5" fill="currentColor" opacity="0.22" />
    </svg>
  )
}

export function DetalhesCantos({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden="true">
      <div className="absolute top-0 left-0">
        <Trilhas />
      </div>
      <div className="absolute top-0 right-0 -scale-x-100">
        <Trilhas />
      </div>
      <div className="absolute bottom-0 left-0">
        <Aneis />
      </div>
      <div className="absolute right-0 bottom-0 -scale-x-100">
        <Aneis />
      </div>
    </div>
  )
}

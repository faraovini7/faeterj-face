import { cn } from "@/lib/utils"

export function SimboloFaceCheck({
  className,
  alt = "Símbolo do FaceCheck",
}: {
  className?: string
  alt?: string
}) {
  return (
    <div className={cn("relative", className)}>
      <img src="/logo-facecheck.png" alt={alt} className="relative z-10 h-auto w-full" />
      <div className="facecheck-leitura pointer-events-none absolute inset-0 z-20" aria-hidden="true">
        <div className="facecheck-brilho absolute inset-0" />
        <div className="absolute inset-x-0 top-[4%] h-[58%] overflow-hidden">
          <div className="facecheck-varredura absolute inset-x-0 h-[16%]" />
        </div>
      </div>
    </div>
  )
}

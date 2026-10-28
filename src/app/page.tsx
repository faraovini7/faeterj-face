import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Faeterj Barra Mansa",
  description: "Página inicial da Faculdade de Educação Tecnológica de Barra Mansa.",
};

export default function Home() {
  return (
    <div className="flex flex-col items-center text-center">
      <img
        src="/logo-faeterj.png"
        alt="Logo da FAETERJ"
        className="h-44 w-auto sm:h-56"
      />
      <h1 className="mt-8 text-4xl font-semibold tracking-tight text-[#0b5f9a] sm:text-5xl">
        Faeterj Barra Mansa
      </h1>
    </div>
  );
}

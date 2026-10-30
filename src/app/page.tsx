import type { Metadata } from "next";
import { SimboloFaceCheck } from "@/components/simbolo-facecheck";

export const metadata: Metadata = {
  title: "FaceCheck · FAETERJ Barra Mansa",
  description: "Página inicial do FaceCheck na Faculdade de Educação Tecnológica de Barra Mansa.",
};

export default function Home() {
  return (
    <div className="flex w-full flex-col items-center text-center">
      <SimboloFaceCheck className="w-[min(32rem,86vw,calc((100svh-16rem)/0.95))] sm:w-[min(34rem,62vw,calc((100svh-12rem)/0.95))]" />
      <h1 className="mt-3 max-w-full px-2 text-[clamp(1.7rem,4.2vw,3rem)] font-semibold tracking-tight whitespace-nowrap text-[#0b5f9a] sm:mt-4">
        Faeterj Barra Mansa
      </h1>
    </div>
  );
}

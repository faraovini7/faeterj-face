import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { Shell } from "@/components/shell";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-source",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "FaceCheck · FAETERJ Barra Mansa",
  description:
    "Check-in acadêmico por biometria facial. Mostra nome, período, idade e a aula da grade, com aviso de atraso.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${sourceSans.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">
        <Shell>{children}</Shell>
        <Toaster />
      </body>
    </html>
  );
}

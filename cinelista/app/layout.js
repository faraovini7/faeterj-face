import Link from "next/link";
import "./globals.css";

export const metadata = {
  title: {
    default: "CineLista",
    template: "%s · CineLista",
  },
  description: "Catálogo de filmes e séries.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <div className="container topo-interno">
            <Link href="/" className="marca">
              CineLista
            </Link>
            <Link href="/titulos/novo" className="botao">
              Cadastrar
            </Link>
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}

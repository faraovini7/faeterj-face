import Link from "next/link";
import { notFound } from "next/navigation";
import { atualizarTitulo } from "../../../actions";
import { Formulario } from "../../../formulario";
import { sql, temBanco } from "@/lib/db";
import { texto } from "@/lib/formatar";
import { lerId } from "@/lib/validar";

export const metadata = {
  title: "Editar",
};

export default async function EditarTitulo({ params, searchParams }) {
  const { id: idParam } = await params;
  const consulta = await searchParams;
  const id = lerId(typeof idParam === "string" ? idParam : "");
  if (!id) notFound();

  if (!temBanco()) {
    return (
      <section className="pagina-form">
        <h1>Editar título</h1>
        <p className="aviso">Defina DATABASE_URL em .env.local para editar um título.</p>
        <p className="voltar">
          <Link href="/">Voltar à lista</Link>
        </p>
      </section>
    );
  }

  let titulo;
  try {
    const linhas = await sql`
      SELECT id, nome, tipo, genero, ano, nota
      FROM titulos
      WHERE id = ${id}
    `;
    titulo = linhas[0];
  } catch {
    return (
      <section className="pagina-form">
        <h1>Editar título</h1>
        <p className="aviso">
          Não foi possível carregar o título. Confira a connection string e se db/schema.sql já rodou no Neon.
        </p>
        <p className="voltar">
          <Link href="/">Voltar à lista</Link>
        </p>
      </section>
    );
  }

  if (!titulo) notFound();

  const erro = texto(consulta.erro);
  const valores = erro
    ? {
        id,
        nome: texto(consulta.nome),
        tipo: texto(consulta.tipo) === "serie" ? "serie" : "filme",
        genero: texto(consulta.genero),
        ano: texto(consulta.ano),
        nota: texto(consulta.nota),
      }
    : {
        id,
        nome: titulo.nome,
        tipo: titulo.tipo,
        genero: titulo.genero,
        ano: String(titulo.ano),
        nota: titulo.nota === null || titulo.nota === undefined ? "" : String(titulo.nota),
      };

  return (
    <section className="pagina-form">
      <div className="cabeca">
        <h1>Editar título</h1>
        <p>Altere os dados e salve. A nota continua opcional.</p>
      </div>
      <Formulario action={atualizarTitulo} valores={valores} erro={erro} botao="Salvar" />
      <p className="voltar">
        <Link href="/">Voltar à lista</Link>
      </p>
    </section>
  );
}

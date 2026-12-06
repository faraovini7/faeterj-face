import Link from "next/link";
import { alternarAssistido, excluirTitulo } from "./actions";
import { estaAssistido, formatarNota, rotuloTipo, texto } from "@/lib/formatar";
import { sql, temBanco } from "@/lib/db";

export default async function Home({ searchParams }) {
  const consulta = await searchParams;
  const tipo = texto(consulta.tipo);
  const filtro = tipo === "filme" || tipo === "serie" ? tipo : "todos";
  const erro = texto(consulta.erro);

  let titulos = [];
  let erroBanco = "";

  if (!temBanco()) {
    erroBanco = "Defina DATABASE_URL em .env.local para listar os títulos.";
  } else {
    try {
      titulos =
        filtro === "todos"
          ? await sql`
              SELECT id, nome, tipo, genero, ano, nota, assistido
              FROM titulos
              ORDER BY criado_em DESC
            `
          : await sql`
              SELECT id, nome, tipo, genero, ano, nota, assistido
              FROM titulos
              WHERE tipo = ${filtro}
              ORDER BY criado_em DESC
            `;
    } catch {
      erroBanco =
        "Não foi possível carregar os títulos. Confira a connection string e se db/schema.sql já rodou no Neon.";
    }
  }

  return (
    <section>
      <div className="cabeca">
        <h1>Filmes e séries</h1>
        <p>Cadastre um título, dê uma nota e marque quando assistir.</p>
      </div>

      <nav className="filtros" aria-label="Filtrar por tipo">
        <Link href="/" className={filtro === "todos" ? "ativo" : undefined} aria-current={filtro === "todos" ? "page" : undefined}>
          Todos
        </Link>
        <Link href="/?tipo=filme" className={filtro === "filme" ? "ativo" : undefined} aria-current={filtro === "filme" ? "page" : undefined}>
          Filmes
        </Link>
        <Link href="/?tipo=serie" className={filtro === "serie" ? "ativo" : undefined} aria-current={filtro === "serie" ? "page" : undefined}>
          Séries
        </Link>
      </nav>

      {erro ? (
        <p className="erro" role="alert">
          {erro}
        </p>
      ) : null}
      {erroBanco ? <p className="aviso">{erroBanco}</p> : null}

      {!erroBanco && titulos.length === 0 ? (
        <p className="vazio">
          {filtro === "todos"
            ? "Nenhum título cadastrado."
            : "Nenhum título nesse filtro."}
        </p>
      ) : null}

      <div className="grade">
        {titulos.map((titulo) => {
          const assistido = estaAssistido(titulo.assistido);
          return (
            <article className="cartao" key={titulo.id}>
              <header className="cartao-topo">
                <h2>{titulo.nome}</h2>
                <span className="selo">{rotuloTipo(titulo.tipo)}</span>
              </header>
              <dl className="dados">
                <div>
                  <dt>Gênero</dt>
                  <dd>{titulo.genero}</dd>
                </div>
                <div>
                  <dt>Ano</dt>
                  <dd>{titulo.ano}</dd>
                </div>
                <div>
                  <dt>Nota</dt>
                  <dd>{formatarNota(titulo.nota)}</dd>
                </div>
                <div>
                  <dt>Assistido</dt>
                  <dd>{assistido ? "Sim" : "Não"}</dd>
                </div>
              </dl>
              <div className="acoes">
                <Link className="botao" href={`/titulos/${titulo.id}/editar`}>
                  Editar
                </Link>
                <form action={alternarAssistido}>
                  <input type="hidden" name="id" value={titulo.id} />
                  <input type="hidden" name="tipo" value={filtro === "todos" ? "" : filtro} />
                  <button type="submit" className="botao">
                    {assistido ? "Desmarcar assistido" : "Marcar assistido"}
                  </button>
                </form>
                <form action={excluirTitulo}>
                  <input type="hidden" name="id" value={titulo.id} />
                  <input type="hidden" name="tipo" value={filtro === "todos" ? "" : filtro} />
                  <button type="submit" className="botao botao-perigo" aria-label={`Excluir ${titulo.nome}`}>
                    Excluir
                  </button>
                </form>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

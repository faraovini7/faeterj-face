import Link from "next/link";
import { criarTitulo } from "../../actions";
import { Formulario } from "../../formulario";
import { texto } from "@/lib/formatar";

export const metadata = {
  title: "Cadastrar",
};

export default async function NovoTitulo({ searchParams }) {
  const consulta = await searchParams;
  const erro = texto(consulta.erro);
  const valores = {
    nome: texto(consulta.nome),
    tipo: texto(consulta.tipo) === "serie" ? "serie" : "filme",
    genero: texto(consulta.genero),
    ano: texto(consulta.ano),
    nota: texto(consulta.nota),
  };

  return (
    <section className="pagina-form">
      <div className="cabeca">
        <h1>Cadastrar título</h1>
        <p>Filme ou série, com gênero, ano e uma nota de 0 a 10.</p>
      </div>
      <Formulario action={criarTitulo} valores={valores} erro={erro} botao="Cadastrar" />
      <p className="voltar">
        <Link href="/">Voltar à lista</Link>
      </p>
    </section>
  );
}

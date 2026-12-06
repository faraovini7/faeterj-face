import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <section className="pagina-form">
      <h1>Título não encontrado</h1>
      <p>Esse cadastro não existe ou já foi excluído.</p>
      <p className="voltar">
        <Link href="/" className="botao">
          Voltar à lista
        </Link>
      </p>
    </section>
  );
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql, temBanco } from "@/lib/db";
import { lerId, validarTitulo } from "@/lib/validar";

function lerCampo(formData, nome) {
  const valor = formData.get(nome);
  return typeof valor === "string" ? valor.trim() : "";
}

function camposDoFormulario(formData) {
  return {
    nome: lerCampo(formData, "nome"),
    tipo: lerCampo(formData, "tipo"),
    genero: lerCampo(formData, "genero"),
    ano: lerCampo(formData, "ano"),
    nota: lerCampo(formData, "nota"),
  };
}

function destinoLista(formData) {
  const tipo = lerCampo(formData, "tipo");
  if (tipo === "filme" || tipo === "serie") return `/?tipo=${tipo}`;
  return "/";
}

function voltarComErro(caminho, erro, campos) {
  const params = new URLSearchParams();
  params.set("erro", erro);
  params.set("nome", campos.nome);
  params.set("tipo", campos.tipo);
  params.set("genero", campos.genero);
  params.set("ano", campos.ano);
  params.set("nota", campos.nota);
  redirect(`${caminho}?${params.toString()}`);
}

const ERRO_BANCO =
  "Não foi possível salvar no banco. Confira DATABASE_URL e se db/schema.sql já rodou no Neon.";

export async function criarTitulo(formData) {
  const campos = camposDoFormulario(formData);
  const validado = validarTitulo(campos);
  if (validado.erro) voltarComErro("/titulos/novo", validado.erro, campos);
  if (!temBanco()) {
    voltarComErro(
      "/titulos/novo",
      "Defina DATABASE_URL em .env.local para salvar no banco.",
      campos,
    );
  }

  let falhou = false;
  try {
    await sql`
      INSERT INTO titulos (nome, tipo, genero, ano, nota)
      VALUES (
        ${validado.nome},
        ${validado.tipo},
        ${validado.genero},
        ${validado.ano},
        ${validado.nota}
      )
    `;
  } catch {
    falhou = true;
  }

  if (falhou) voltarComErro("/titulos/novo", ERRO_BANCO, campos);

  revalidatePath("/");
  redirect("/");
}

export async function atualizarTitulo(formData) {
  const campos = camposDoFormulario(formData);
  const id = lerId(lerCampo(formData, "id"));
  const caminho = id ? `/titulos/${id}/editar` : "/titulos/novo";
  const validado = validarTitulo(campos);

  if (!id) voltarComErro("/titulos/novo", "Título não encontrado.", campos);
  if (validado.erro) voltarComErro(caminho, validado.erro, campos);
  if (!temBanco()) {
    voltarComErro(
      caminho,
      "Defina DATABASE_URL em .env.local para salvar no banco.",
      campos,
    );
  }

  let falhou = false;
  let ausente = false;
  try {
    const linhas = await sql`
      UPDATE titulos
      SET nome = ${validado.nome},
          tipo = ${validado.tipo},
          genero = ${validado.genero},
          ano = ${validado.ano},
          nota = ${validado.nota}
      WHERE id = ${id}
      RETURNING id
    `;
    ausente = linhas.length === 0;
  } catch {
    falhou = true;
  }

  if (falhou) voltarComErro(caminho, ERRO_BANCO, campos);
  if (ausente) redirect("/");

  revalidatePath("/");
  revalidatePath(caminho);
  redirect("/");
}

export async function excluirTitulo(formData) {
  const destino = destinoLista(formData);
  const id = lerId(lerCampo(formData, "id"));
  if (!id || !temBanco()) redirect(destino);

  let falhou = false;
  try {
    await sql`DELETE FROM titulos WHERE id = ${id}`;
  } catch {
    falhou = true;
  }

  if (falhou) redirect(`${destino}${destino.includes("?") ? "&" : "?"}erro=${encodeURIComponent("Não foi possível excluir o título.")}`);

  revalidatePath("/");
  redirect(destino);
}

export async function alternarAssistido(formData) {
  const destino = destinoLista(formData);
  const id = lerId(lerCampo(formData, "id"));
  if (!id || !temBanco()) redirect(destino);

  let falhou = false;
  try {
    await sql`
      UPDATE titulos
      SET assistido = NOT assistido
      WHERE id = ${id}
    `;
  } catch {
    falhou = true;
  }

  if (falhou) {
    redirect(
      `${destino}${destino.includes("?") ? "&" : "?"}erro=${encodeURIComponent("Não foi possível marcar o título.")}`,
    );
  }

  revalidatePath("/");
  redirect(destino);
}

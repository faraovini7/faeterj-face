# CineLista

Mini catálogo de filmes e séries da prova prática de Web III da FAETERJ Barra Mansa.

## Integrantes

- Marcus Vinicius do Nascimento Martins
- Integrante 2

## Descrição

O CineLista cadastra filmes e séries numa única tabela. A página inicial lista os títulos em cartões, filtra por tipo e deixa editar, excluir e marcar como assistido.

## Tecnologias

- Next.js (App Router) e JavaScript, sem TypeScript
- React Server Components para ler os dados
- Server Actions para cadastrar, editar, excluir e marcar assistido
- CSS em `app/globals.css`, sem Tailwind, Bootstrap ou biblioteca de componentes
- PostgreSQL no Neon, com o driver `@neondatabase/serverless` e SQL escrito à mão

## Como criar o banco

1. Crie uma conta gratuita em [https://neon.tech](https://neon.tech) e um projeto novo.
2. No painel do Neon, abra o **SQL Editor**.
3. Cole e execute o conteúdo de `db/schema.sql`. O script cria a tabela `titulos`.
4. Ainda no painel, copie a connection string do projeto.

## Como rodar

Na pasta deste projeto (`cinelista`, se ele estiver dentro de outro repositório):

```bash
cp .env.example .env.local
```

Abra `.env.local` e cole a connection string na variável `DATABASE_URL`. O arquivo `.env.example` fica com o valor em branco de propósito. Não commite `.env.local` e não coloque a connection string no código.

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

O cadastro valida no servidor: nome obrigatório, ano válido e nota entre 0 e 10 ou vazia. Se algum campo falhar, a mensagem aparece no formulário.

## Entrega

O repositório público da dupla deve se chamar `web3-cinelista-nome1-nome2`. Os dois integrantes entram em Settings → Collaborators, e cada um faz commits ao longo do trabalho. O deploy na Vercel é ponto extra: a mesma `DATABASE_URL` entra nas variáveis de ambiente do projeto, nunca no Git.

-- Execute este script no SQL Editor do Neon.
-- Ele cria a única tabela do CineLista.

CREATE TABLE titulos (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('filme', 'serie')),
  genero VARCHAR(60) NOT NULL,
  ano INTEGER NOT NULL,
  nota NUMERIC(3,1) CHECK (nota BETWEEN 0 AND 10),
  assistido BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

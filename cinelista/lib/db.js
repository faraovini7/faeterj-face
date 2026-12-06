import { neon } from "@neondatabase/serverless";

// A connection string fica só em .env.local (ou no painel da Vercel).
export const sql = neon(process.env.DATABASE_URL);

export function temBanco() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

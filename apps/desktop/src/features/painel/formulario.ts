import { z } from "zod";

/** Opções de personalização oferecidas no painel. */
export const OPCOES = [
  "Mais detalhado",
  "Mais objetivo",
  "Mais técnico",
  "Mais profissional",
  "Mais criativo",
  "Mais simples",
  "Programação",
  "Geração de imagens",
  "Pesquisa e análise",
] as const;

export const LIMITE_OBJETIVO = 1_000;
export const LIMITE_PROMPT = 8_000;

function campo(vazio: string, limite: number) {
  return z.string().trim().min(1, vazio).max(limite, `Use no máximo ${limite} caracteres.`);
}

export const esquema = z.object({
  objetivo: campo("Conte o que você deseja alcançar.", LIMITE_OBJETIVO),
  prompt: campo("Cole ou escreva o seu prompt.", LIMITE_PROMPT),
  opcoes: z.array(z.enum(OPCOES)),
});

export type Pedido = z.infer<typeof esquema>;

import { z } from "zod";

/** Estilos sempre à mão. */
export const OPCOES = ["Mais objetivo", "Mais detalhado", "Mais técnico"] as const;
/** Ajustes prontos, atrás do botão "Mais ajustes". */
export const EXTRAS = ["Mais curto", "Mais formal", "Mais simples", "Com exemplos", "Em tópicos"] as const;

export const LIMITE_PROMPT = 8_000;
export const LIMITE_SOBRE = 600;

/** Onde o "Sobre você" fica neste computador. */
export const CHAVE_SOBRE = "sobre";
export const lerSobre = () => localStorage.getItem(CHAVE_SOBRE) ?? "";

function campo(vazio: string, limite: number) {
  return z.string().trim().min(1, vazio).max(limite, `Use no máximo ${limite} caracteres.`);
}

export const esquema = z.object({
  prompt: campo("Escreva o seu pedido.", LIMITE_PROMPT),
  opcoes: z.array(z.enum([...OPCOES, ...EXTRAS])),
});

export type Pedido = z.infer<typeof esquema>;

const SENSIVEIS: [string, RegExp][] = [
  ["número de cartão", /\b(?:\d[ -]?){15,16}\b/],
  ["CPF", /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/],
  ["telefone", /(?:\(\d{2}\)\s?|\b\d{2}\s)9?\d{4}[- ]?\d{4}\b/],
];

/** Nome do dado pessoal que o texto parece conter. É um palpite para avisar, não uma garantia. */
export function dadoSensivel(texto: string): string | null {
  return SENSIVEIS.find(([, padrao]) => padrao.test(texto))?.[0] ?? null;
}

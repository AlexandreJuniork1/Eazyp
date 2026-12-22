import { describe, expect, it } from "vitest";
import { escolher, ESPONTANEAS_POR_DIA, FRASES, PAUSA_ESPONTANEA_MS, PAUSA_MS } from "./falas";

const AGORA = new Date(2026, 11, 22, 10).getTime();
const memoria = { ultima: 0, espontanea: 0, dia: "", hoje: 0, recentes: [] as string[], conhecida: true };

describe("falas", () => {
  it("fica quieta se falou há pouco, menos para avisar o resultado", () => {
    const recente = { ...memoria, ultima: AGORA - PAUSA_MS + 1 };
    expect(escolher("arrastar", recente, AGORA)).toBeNull();
    expect(escolher("pronto", recente, AGORA)).not.toBeNull();
  });

  it("limita as falas espontâneas por intervalo e por dia", () => {
    const hoje = new Date(AGORA).toDateString();
    expect(escolher("acordar", { ...memoria, espontanea: AGORA - PAUSA_ESPONTANEA_MS + 1 }, AGORA)).toBeNull();
    expect(escolher("acordar", { ...memoria, dia: hoje, hoje: ESPONTANEAS_POR_DIA }, AGORA)).toBeNull();
    // No dia seguinte a conta recomeça.
    expect(escolher("acordar", { ...memoria, dia: "ontem", hoje: ESPONTANEAS_POR_DIA }, AGORA)).not.toBeNull();
  });

  it("não repete as frases recentes e ensina a silenciar na primeira vez", () => {
    const [a, b, c] = FRASES.arrastar;
    expect(escolher("arrastar", { ...memoria, recentes: [a, b] }, AGORA)?.texto).toBe(c);
    expect(escolher("inicio", { ...memoria, conhecida: false }, AGORA)?.texto).toContain("silencie na bandeja");
  });

  it("cabe no balão", () => {
    for (const frase of Object.values(FRASES).flat()) expect(frase.length).toBeLessThanOrEqual(72);
  });
});

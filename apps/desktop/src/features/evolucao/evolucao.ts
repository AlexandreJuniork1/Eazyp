import { isTauri } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { CONQUISTAS, type Conquista, type NomeDaFlecha, type NomeDaReacao, type NomeDoAcessorio, type Tipo } from "./conquistas";

/** Quantos prompts já saíram e o que a raposa usa agora. */
export type Evolucao = {
  prompts: number;
  acessorio: NomeDoAcessorio | null;
  flecha: NomeDaFlecha | null;
  /** Como a raposa comemora quando a pessoa copia um prompt. */
  reacao: NomeDaReacao | null;
};

const CHAVE = "evolucao";
const EVENTO = "evolucao:mudou";

/** Valor estragado vira zero; item desconhecido ou ainda bloqueado vira nenhum. */
export function lerEvolucao(): Evolucao {
  let salvo: Partial<Record<keyof Evolucao, unknown>> = {};
  try {
    salvo = { ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") };
  } catch {
    // Começa do zero.
  }
  const prompts = Number.isSafeInteger(salvo.prompts) ? Math.max(salvo.prompts as number, 0) : 0;
  const usando = (tipo: Tipo) =>
    CONQUISTAS.find((c) => c.tipo === tipo && c.id === salvo[tipo] && c.prompts <= prompts)?.id ?? null;
  return {
    prompts,
    acessorio: usando("acessorio") as NomeDoAcessorio | null,
    flecha: usando("flecha") as NomeDaFlecha | null,
    reacao: usando("reacao") as NomeDaReacao | null,
  };
}

function salvar(evolucao: Evolucao) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(evolucao));
  } catch (erro) {
    // É enfeite: não pode derrubar a geração, que já foi paga.
    console.error(erro);
  }
  // O valor vai junto: a outra janela pode receber o aviso antes de enxergar o que foi gravado.
  if (isTauri()) emit(EVENTO, evolucao)?.catch(console.error);
  return evolucao;
}

/** Conta um prompt gerado. Devolve o que foi ganho agora, já em uso. */
export function contarPrompt(): Conquista | undefined {
  const atual = lerEvolucao();
  const prompts = atual.prompts + 1;
  const ganha = CONQUISTAS.find((c) => c.prompts === prompts);
  salvar({ ...atual, prompts, ...(ganha && { [ganha.tipo]: ganha.id }) });
  return ganha;
}

/** Troca o acessório ou a flecha em uso; `null` tira. */
export const usar = (tipo: Tipo, id: Conquista["id"] | null) => salvar({ ...lerEvolucao(), [tipo]: id });

/** Acompanha as trocas feitas em qualquer janela. */
export function useEvolucao() {
  const [evolucao, setEvolucao] = useState(lerEvolucao);
  useEffect(() => {
    if (!isTauri()) return;
    const inscricao = listen<Evolucao>(EVENTO, ({ payload }) => setEvolucao(payload));
    return () => void inscricao.then((parar) => parar()).catch(console.error);
  }, []);
  return [evolucao, setEvolucao] as const;
}

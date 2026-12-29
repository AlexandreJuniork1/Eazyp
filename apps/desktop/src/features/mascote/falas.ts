import { invoke, isTauri } from "@tauri-apps/api/core";

/** Frases curtas. Nenhuma afirma um resultado que não aconteceu. */
export const FRASES = {
  primeira: ["Oi! Sou a raposa do Eazyp. Se eu falar demais, me silencie na bandeja."],
  inicio: ["Cheguei. Arco nas costas.", "Capuz no lugar.", "Por aqui."],
  acordar: ["Hm? Já acordei.", "Só estava de olhos fechados.", "Voltei."],
  muitosCliques: ["Calma, sou uma só.", "Isso faz cócegas."],
  carinho: ["Assim eu fico mal-acostumada.", "Isso faz cócegas."],
  arrastar: ["Boa vista daqui.", "Novo esconderijo.", "Aqui está bom."],
  aumentar: ["Agora me veem de longe."],
  diminuir: ["Modo discreto."],
  pronto: ["Pronto. Dê uma olhada.", "Flecha no alvo."],
  conquista: ["Olha só o que eu ganhei!", "Coisa nova! Tem mais no guarda-roupa."],
  erro: ["Essa flecha não saiu. Veja o motivo."],
} as const;

export type Assunto = keyof typeof FRASES;

/** Intervalo mínimo entre uma fala e outra. */
export const PAUSA_MS = 2 * 60_000;
/** Fala de início e de acordar: ainda mais rara, porque basta passar o mouse. */
export const PAUSA_ESPONTANEA_MS = 20 * 60_000;
export const ESPONTANEAS_POR_DIA = 6;
/** Não esperam a pausa: resultado que a pessoa pediu, e conquista, que é rara. */
const URGENTES: Assunto[] = ["pronto", "erro", "conquista"];
const ESPONTANEAS: Assunto[] = ["inicio", "acordar"];
const CHAVE = "falas";

type Memoria = { ultima: number; espontanea: number; dia: string; hoje: number; recentes: string[]; conhecida: boolean };

function ler(): Memoria {
  const vazia = { ultima: 0, espontanea: 0, dia: "", hoje: 0, recentes: [], conhecida: false };
  try {
    return { ...vazia, ...JSON.parse(localStorage.getItem(CHAVE) ?? "{}") };
  } catch {
    return vazia;
  }
}

/** Decide se é hora de falar e o quê. `null` quando é melhor ficar quieta. */
export function escolher(assunto: Assunto, memoria: Memoria, agora: number) {
  const dia = new Date(agora).toDateString();
  const hoje = memoria.dia === dia ? memoria.hoje : 0;
  const espontanea = ESPONTANEAS.includes(assunto);
  if (!URGENTES.includes(assunto) && agora - memoria.ultima < PAUSA_MS) return null;
  if (espontanea && (agora - memoria.espontanea < PAUSA_ESPONTANEA_MS || hoje >= ESPONTANEAS_POR_DIA)) return null;

  const real: Assunto = assunto === "inicio" && !memoria.conhecida ? "primeira" : assunto;
  const todas: readonly string[] = FRASES[real];
  const novas = todas.filter((frase) => !memoria.recentes.includes(frase));
  const opcoes = novas.length ? novas : todas;
  const texto = opcoes[Math.floor(Math.random() * opcoes.length) % opcoes.length]!;

  const proxima: Memoria = {
    ultima: agora,
    espontanea: espontanea ? agora : memoria.espontanea,
    dia,
    hoje: espontanea ? hoje + 1 : hoje,
    recentes: [texto, ...memoria.recentes].slice(0, 3),
    conhecida: memoria.conhecida || real === "primeira",
  };
  return { texto, memoria: proxima };
}

/** Pede o balão. Só conta como dita se o Windows realmente o mostrou. */
export async function falar(assunto: Assunto) {
  if (!isTauri()) return;
  const escolha = escolher(assunto, ler(), Date.now());
  if (!escolha) return;
  try {
    if (await invoke<boolean>("falar", { texto: escolha.texto })) {
      localStorage.setItem(CHAVE, JSON.stringify(escolha.memoria));
    }
  } catch (erro) {
    console.error(erro);
  }
}

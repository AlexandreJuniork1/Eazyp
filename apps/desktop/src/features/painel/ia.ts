import { invoke, isTauri } from "@tauri-apps/api/core";
import { emit } from "@tauri-apps/api/event";
import type { Estado } from "../mascote/estados";
import type { Pedido } from "./formulario";

/** Provedores oferecidos; o primeiro modelo de cada um é o padrão. */
export const PROVEDORES = [
  {
    id: "gemini",
    nome: "Google Gemini",
    site: "aistudio.google.com",
    aviso:
      "Tem plano gratuito. Nele, o Google pode usar e ler o que você enviar: não mande dados pessoais ou sigilosos.",
    modelos: [
      { id: "gemini-3.5-flash-lite", nome: "Gemini 3.5 Flash-Lite (mais rápido)" },
      { id: "gemini-3.8-flash", nome: "Gemini 3.8 Flash (mais caprichado)" },
    ],
  },
  {
    id: "openai",
    nome: "OpenAI",
    site: "platform.openai.com",
    aviso: "O uso é pago e exige créditos na sua conta da OpenAI.",
    modelos: [
      { id: "gpt-6.2-sol", nome: "GPT-6.2 Sol (equilibrado)" },
      { id: "gpt-6.3-astra", nome: "GPT-6.3 Astra (melhor qualidade)" },
      { id: "gpt-6-luna", nome: "GPT-6 Luna (mais barato)" },
    ],
  },
  {
    id: "anthropic",
    nome: "Anthropic",
    site: "platform.claude.com",
    aviso: "O uso é pago e exige créditos na sua conta da Anthropic.",
    modelos: [
      { id: "claude-opus-5-6", nome: "Claude Opus 5.6 (melhor qualidade)" },
      { id: "claude-sonnet-5-6", nome: "Claude Sonnet 5.6 (equilibrado)" },
      { id: "claude-haiku-5-5", nome: "Claude Haiku 5.5 (mais barato)" },
    ],
  },
] as const;

export type Provedor = (typeof PROVEDORES)[number];
/** Preferência salva; o que for desconhecido vira o padrão. */
export const acharProvedor = (id: string | null): Provedor =>
  PROVEDORES.find((p) => p.id === id) ?? PROVEDORES[0];
export const acharModelo = (provedor: Provedor, id: string | null): string =>
  provedor.modelos.find((m) => m.id === id)?.id ?? provedor.modelos[0].id;

export type Resposta = { prompt_melhorado: string };
/** Fora do `prompt`, o resultado é o próprio texto da pessoa, corrigido, resumido ou traduzido. */
export type Acao = "prompt" | "corrigir" | "resumir" | "traduzir";
export type PedidoCompleto = Pedido & {
  provedor: string;
  modelo: string;
  anterior?: string;
  ajuste?: string;
  sobre?: string;
  imagem?: string;
  acao?: Acao;
};

export const melhorar = (pedido: PedidoCompleto) => invoke<Resposta>("melhorar", { pedido });
export const cancelar = () => invoke<void>("cancelar");
/** Deixa marcar um pedaço da tela; devolve o PNG em base64, ou nada se a pessoa desistiu. */
export const recortar = () => invoke<string | null>("recortar");
export const temChave = (provedor: string) => invoke<boolean>("tem_chave", { provedor });
export const salvarChave = (provedor: string, chave: string) =>
  invoke<void>("salvar_chave", { provedor, chave });
export const removerChave = (provedor: string) => invoke<void>("remover_chave", { provedor });
/** Abre no navegador a página onde se cria a chave do provedor. */
export const abrirSite = (provedor: string) => invoke<void>("abrir_site", { provedor });

/** Abre no navegador a IA onde a pessoa vai colar o prompt. */
export const abrirIa = (ia: string) => invoke<void>("abrir_ia", { ia });

/** De onde a Flechada tirou o texto; volta igual para o Rust na hora de colar. */
export type Alvo = { texto: string; janela: number; x: number; y: number; acao: Acao };
/** Atira a flecha e troca a seleção pelo prompt. A raposa avisa se não der para colar. */
export const colarFlechada = (alvo: Alvo, prompt: string) =>
  invoke<void>("colar_flechada", { alvo, prompt });
/** Tecla em uso e as opções, como pares de identificação e nome. */
export type Teclas = { atual: string; opcoes: [string, string][] };
export const teclasDaFlechada = () => invoke<Teclas>("teclas_da_flechada");
export const escolherTecla = (id: string) => invoke<void>("escolher_tecla", { id });
export const esconderPainel = () => invoke<void>("esconder_painel");
export const mostrarPainel = () => invoke<void>("mostrar_painel");

/** Texto do erro; chave recém-criada costuma demorar a valer, então avisa. */
export function mensagemDeErro(falha: unknown): string {
  const texto = String(falha);
  return texto.includes("recusou a chave")
    ? `${texto} Se a chave acabou de ser criada, espere um minuto e tente de novo.`
    : texto;
}

/** Muda a cara da raposa conforme o andamento real da operação. */
export function avisarMascote(estado: Estado) {
  emit("mascote:estado", estado).catch(console.error);
}

/** Conta à raposa o que a pessoa está fazendo, sem mudar o estado da operação. */
export function reagirMascote(reacao: "digitando" | "copiado" | "conquista") {
  if (isTauri()) emit("mascote:reacao", reacao)?.catch(console.error);
}

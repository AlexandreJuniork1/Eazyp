import { invoke } from "@tauri-apps/api/core";
import { emit } from "@tauri-apps/api/event";
import type { Estado } from "../mascote/estados";
import type { Pedido } from "./formulario";

/** Modelos da Anthropic oferecidos; o primeiro é o padrão. */
export const MODELOS = [
  { id: "claude-opus-5-6", nome: "Claude Opus 5.6 (melhor qualidade)" },
  { id: "claude-sonnet-5-6", nome: "Claude Sonnet 5.6 (equilibrado)" },
  { id: "claude-haiku-5-5", nome: "Claude Haiku 5.5 (mais barato)" },
] as const;

export type Resposta = { prompt_melhorado: string; perguntas: string[] };
export type PedidoCompleto = Pedido & { modelo: string; anterior?: string; ajuste?: string };

export const melhorar = (pedido: PedidoCompleto) => invoke<Resposta>("melhorar", { pedido });
export const temChave = () => invoke<boolean>("tem_chave");
export const salvarChave = (chave: string) => invoke<void>("salvar_chave", { chave });
export const removerChave = () => invoke<void>("remover_chave");

/** Muda a cara da raposa conforme o andamento real da operação. */
export function avisarMascote(estado: Estado) {
  emit("mascote:estado", estado).catch(console.error);
}

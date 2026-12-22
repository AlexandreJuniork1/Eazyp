import fechada from "../../assets/mascote/concluida.png";
import aberta from "../../assets/mascote/neutra.png";

/**
 * Cada estado combina uma cabeça (olhos abertos ou fechados), um selo e um movimento.
 * O selo é desenhado à parte para poder se mexer e ganhar cor.
 */
export const ESTADOS = {
  neutro: { imagem: aberta, selo: null, movimento: "", descricao: "aguardando você" },
  focado: { imagem: aberta, selo: "codigo", movimento: "focar", descricao: "recebeu uma tarefa" },
  pensando: { imagem: aberta, selo: "duvida", movimento: "pensar", descricao: "analisando a solicitação" },
  processando: { imagem: aberta, selo: "pontos", movimento: "trabalhar", descricao: "melhorando o prompt" },
  concluido: { imagem: fechada, selo: "certo", movimento: "pular", descricao: "operação concluída" },
  alerta: { imagem: aberta, selo: "exclamacao", movimento: "sacudir", descricao: "precisa de atenção" },
  erro: { imagem: aberta, selo: "aviso", movimento: "encolher", descricao: "ocorreu uma falha" },
  dormindo: { imagem: fechada, selo: "sono", movimento: "", descricao: "em espera" },
} as const;

export type Estado = keyof typeof ESTADOS;
export type NomeDoSelo = Exclude<(typeof ESTADOS)[Estado]["selo"], null>;

/** Protege a interface de nomes de estado desconhecidos vindos de eventos. */
export function ehEstado(valor: unknown): valor is Estado {
  return typeof valor === "string" && Object.hasOwn(ESTADOS, valor);
}

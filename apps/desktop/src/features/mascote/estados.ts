import fechada from "../../assets/mascote/concluida.png";
import aberta from "../../assets/mascote/neutra.png";

/**
 * Cada estado combina uma cabeça (olhos abertos ou fechados), expressão, enfeite, selo e movimento.
 * O selo é desenhado à parte para poder se mexer e ganhar cor.
 */
export const ESTADOS = {
  neutro: { imagem: aberta, selo: null, movimento: "", descricao: "aguardando você", cara: null, enfeite: null },
  focado: { imagem: aberta, selo: "codigo", movimento: "focar", descricao: "recebeu uma tarefa", cara: null, enfeite: null },
  pensando: { imagem: aberta, selo: "duvida", movimento: "pensar", descricao: "analisando a solicitação", cara: "olhando", enfeite: null },
  processando: { imagem: aberta, selo: "pontos", movimento: "trabalhar", descricao: "melhorando o prompt", cara: null, enfeite: null },
  concluido: { imagem: fechada, selo: "certo", movimento: "pular", descricao: "operação concluída", cara: null, enfeite: "brilhos" },
  alerta: { imagem: aberta, selo: "exclamacao", movimento: "sacudir", descricao: "precisa de atenção", cara: "surpresa", enfeite: null },
  erro: { imagem: aberta, selo: "aviso", movimento: "encolher", descricao: "ocorreu uma falha", cara: "preocupada", enfeite: "gota" },
  dormindo: { imagem: fechada, selo: "sono", movimento: "", descricao: "em espera", cara: null, enfeite: null },
} as const;

export type Estado = keyof typeof ESTADOS;
export type NomeDoSelo = Exclude<(typeof ESTADOS)[Estado]["selo"], null>;

/** Protege a interface de nomes de estado desconhecidos vindos de eventos. */
export function ehEstado(valor: unknown): valor is Estado {
  return typeof valor === "string" && Object.hasOwn(ESTADOS, valor);
}

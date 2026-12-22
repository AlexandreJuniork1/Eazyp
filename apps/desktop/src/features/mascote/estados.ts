import alerta from "../../assets/mascote/alerta.png";
import concluida from "../../assets/mascote/concluida.png";
import dormindo from "../../assets/mascote/dormindo.png";
import erro from "../../assets/mascote/erro.png";
import focada from "../../assets/mascote/focada.png";
import neutra from "../../assets/mascote/neutra.png";
import pensando from "../../assets/mascote/pensando.png";
import processando from "../../assets/mascote/processando.png";

/** Imagem e descrição de cada estado do mascote. */
export const ESTADOS = {
  neutro: { imagem: neutra, descricao: "aguardando você" },
  focado: { imagem: focada, descricao: "recebeu uma tarefa" },
  pensando: { imagem: pensando, descricao: "analisando a solicitação" },
  processando: { imagem: processando, descricao: "melhorando o prompt" },
  concluido: { imagem: concluida, descricao: "operação concluída" },
  alerta: { imagem: alerta, descricao: "precisa de atenção" },
  erro: { imagem: erro, descricao: "ocorreu uma falha" },
  dormindo: { imagem: dormindo, descricao: "em espera" },
} as const;

export type Estado = keyof typeof ESTADOS;

/** Protege a interface de nomes de estado desconhecidos vindos de eventos. */
export function ehEstado(valor: unknown): valor is Estado {
  return typeof valor === "string" && Object.hasOwn(ESTADOS, valor);
}

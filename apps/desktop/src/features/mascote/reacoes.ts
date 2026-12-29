import type { NomeDaCara } from "./Cara";
import type { NomeDoEnfeite } from "./Enfeite";

/** Uma reação curta: movimento, expressão e enfeite, que somem sozinhos após `ms`. */
export type Reacao = {
  movimento: string;
  cara?: NomeDaCara;
  olhosFechados?: boolean;
  enfeite?: NomeDoEnfeite;
  ms: number;
};

export const REACOES = {
  oi: { movimento: "pular", cara: "surpresa", ms: 700 },
  feliz: { movimento: "espiar", cara: "corada", olhosFechados: true, ms: 1400 },
  sacudida: { movimento: "sacudir", ms: 750 },
  tonta: { movimento: "sacudir", cara: "tonta", enfeite: "estrelas", ms: 2000 },
  carinho: { movimento: "aconchegar", cara: "corada", olhosFechados: true, enfeite: "coracoes", ms: 2000 },
  pouso: { movimento: "pular", cara: "corada", olhosFechados: true, ms: 800 },
  esticar: { movimento: "esticar", cara: "surpresa", ms: 600 },
  espreguicar: { movimento: "espreguicar", cara: "bocejo", olhosFechados: true, ms: 1600 },
  olhar: { movimento: "olhar", cara: "olhando", ms: 2000 },
  atenta: { movimento: "focar", cara: "olhando", ms: 2500 },
  comemorar: { movimento: "pular", olhosFechados: true, enfeite: "brilhos", ms: 1600 },
  // As duas são ganhas com o uso e trocam a de comemorar.
  danca: { movimento: "dancar", olhosFechados: true, enfeite: "estrelas", ms: 1800 },
  amor: { movimento: "aconchegar", cara: "corada", olhosFechados: true, enfeite: "coracoes", ms: 2000 },
  // Diferente de comemorar: vem logo depois do pulo de "concluido", e igual passaria batido.
  conquista: { movimento: "aconchegar", cara: "corada", olhosFechados: true, enfeite: "estrelas", ms: 2000 },
  flechada: { movimento: "atirar", cara: "olhando", ms: 500 },
} as const satisfies Record<string, Reacao>;

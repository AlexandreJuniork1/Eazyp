/** Prêmios por prompts gerados, na ordem em que são ganhos. */
export const CONQUISTAS = [
  { id: "cachecol", tipo: "acessorio", nome: "Cachecol", prompts: 5 },
  { id: "fogo", tipo: "flecha", nome: "Flecha de fogo", prompts: 10 },
  { id: "oculos", tipo: "acessorio", nome: "Óculos", prompts: 15 },
  { id: "danca", tipo: "reacao", nome: "Dança", prompts: 20 },
  { id: "chapeu", tipo: "acessorio", nome: "Chapéu", prompts: 30 },
  { id: "estrela", tipo: "flecha", nome: "Flecha de estrela", prompts: 40 },
  { id: "amor", tipo: "reacao", nome: "Corações", prompts: 50 },
  { id: "coroa", tipo: "acessorio", nome: "Coroa", prompts: 60 },
] as const;

export type Conquista = (typeof CONQUISTAS)[number];
export type Tipo = Conquista["tipo"];
export type NomeDoAcessorio = Extract<Conquista, { tipo: "acessorio" }>["id"];
export type NomeDaReacao = Extract<Conquista, { tipo: "reacao" }>["id"];
export type NomeDaFlecha = Extract<Conquista, { tipo: "flecha" }>["id"];

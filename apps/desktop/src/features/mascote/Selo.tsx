import type { NomeDoSelo } from "./estados";

const AZUL = "#3B82F6";
const VERMELHO = "#D64545";
const ESCURO = "#171717";

/** Azul para atividade, vermelho só para erro; o resto fica monocromático. */
const SELOS: Record<NomeDoSelo, { cor: string; texto: string }> = {
  codigo: { cor: AZUL, texto: "</>" },
  duvida: { cor: AZUL, texto: "?" },
  pontos: { cor: AZUL, texto: "•••" },
  certo: { cor: ESCURO, texto: "✓" },
  exclamacao: { cor: ESCURO, texto: "!" },
  aviso: { cor: VERMELHO, texto: "✕" },
  sono: { cor: ESCURO, texto: "zZ" },
};

/** Bolinha no canto da raposa; o ícone muda junto, para a cor não ser o único sinal. */
export function Selo({ nome }: { nome: NomeDoSelo }) {
  const { cor, texto } = SELOS[nome];
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" data-selo={nome} className={`selo selo-${nome}`}>
      <circle cx="20" cy="20" r="18" fill={cor} stroke="#fff" strokeWidth="3" />
      <text x="20" y="21" fill="#fff" fontSize={texto.length > 1 ? 16 : 24} fontWeight="700" textAnchor="middle" dominantBaseline="middle">
        {texto}
      </text>
    </svg>
  );
}

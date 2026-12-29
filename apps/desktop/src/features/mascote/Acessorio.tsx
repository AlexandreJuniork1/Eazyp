import type { ReactNode } from "react";
import chapeu from "../../assets/mascote/acessorios/chapeu.png";
import coroa from "../../assets/mascote/acessorios/coroa.png";
import oculos from "../../assets/mascote/acessorios/oculos.png";
import type { NomeDoAcessorio } from "../evolucao/conquistas";

const TRACO = "#171717";
const PANO = "#fdfdfd";
/** Volta no pescoço, duas pontas ao vento e o nó por cima, nesta ordem. */
const CACHECOL = [
  "M8 118Q61 145 113 118Q117 124 114 130Q61 152 8 130Q4 124 8 118Z",
  "M100 126Q113 128 121 136L113 140Q107 136 97 135Z",
  "M101 122Q113 116 128 118L126 130Q115 126 102 132Z",
  "M94 122Q100 117 106 122Q109 129 104 135Q97 139 92 133Q90 127 94 122Z",
];

/** Os PNG já vêm alinhados à cabeça, nos mesmos 145 px. */
const DESENHOS: Record<NomeDoAcessorio, ReactNode> = {
  cachecol: (
    <g stroke={TRACO} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      {/* O contorno branco vai por baixo de tudo, para aparecer também em fundo escuro. */}
      <path d={CACHECOL.join("")} stroke="#fff" strokeWidth="7" />
      {CACHECOL.map((d) => (
        <path key={d} d={d} fill={PANO} />
      ))}
      <path d="M22 127L20 133M38 132L37 138M54 134.5V140M70 134.5L71 140M118 118L116 126M123 118L121 127" fill="none" />
    </g>
  ),
  oculos: <image href={oculos} width="145" height="145" />,
  chapeu: <image href={chapeu} width="145" height="145" />,
  coroa: <image href={coroa} width="145" height="145" />,
};

/** Só o desenho, para quem já tem um `svg` (o guarda-roupa recorta cada um). */
export const DesenhoDoAcessorio = ({ nome }: { nome: NomeDoAcessorio }) => DESENHOS[nome];

/** Acessório ganho com o uso. Fica por cima da cara e se mexe com a cabeça. */
export function Acessorio({ nome }: { nome: NomeDoAcessorio }) {
  return (
    <svg viewBox="0 0 145 145" aria-hidden="true" data-acessorio={nome} className="pointer-events-none absolute inset-0 h-full w-full">
      {DESENHOS[nome]}
    </svg>
  );
}

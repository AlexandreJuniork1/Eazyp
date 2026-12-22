/** Expressões desenhadas sobre a cabeça de olhos fechados, sem alterar o PNG original. */
export type NomeDaCara = "surpresa" | "tonta" | "preocupada" | "olhando" | "bocejo" | "corada";

const TRACO = "#171717";
/** Centros dos olhos e da boca, medidos no PNG de 145 px. */
const OLHOS = [45.5, 79.5];
const OLHO_Y = 112;
const BOCA = { x: 62, y: 125 };

/** Cobre o olho fechado do PNG para desenhar outro no lugar. */
const remendo = (x: number) => <ellipse cx={x} cy={OLHO_Y} rx="11" ry="6" fill="#fdfdfd" />;

function olho(nome: NomeDaCara, x: number, lado: number) {
  if (nome === "tonta") {
    return (
      <path d={`M${x - 5} ${OLHO_Y - 4}l10 8M${x + 5} ${OLHO_Y - 4}l-10 8`} stroke={TRACO} strokeWidth="3" strokeLinecap="round" />
    );
  }
  const desvio = nome === "olhando" ? 3 : 0;
  return (
    <>
      <circle cx={x + desvio} cy={OLHO_Y - desvio / 2} r={nome === "surpresa" ? 6 : 4.5} fill={TRACO} />
      <circle cx={x + desvio + 1.5} cy={OLHO_Y - desvio / 2 - 2} r="1.7" fill="#fff" />
      {/* Sobrancelhas erguidas no meio: cara de preocupação. */}
      {nome === "preocupada" && (
        <path d={`M${x - 7 * lado} ${OLHO_Y - 4}l${12 * lado} -5`} stroke={TRACO} strokeWidth="2.5" strokeLinecap="round" />
      )}
    </>
  );
}

export function Cara({ nome }: { nome: NomeDaCara }) {
  const trocaOlhos = nome !== "bocejo" && nome !== "corada";
  return (
    <svg viewBox="0 0 145 145" aria-hidden="true" data-cara={nome} className="pointer-events-none absolute inset-0 h-full w-full">
      {trocaOlhos &&
        OLHOS.map((x, indice) => (
          <g key={x}>
            {remendo(x)}
            {olho(nome, x, indice === 0 ? 1 : -1)}
          </g>
        ))}
      {(nome === "surpresa" || nome === "bocejo") && (
        <ellipse cx={BOCA.x} cy={BOCA.y + 1} rx={nome === "bocejo" ? 6 : 3.5} ry={nome === "bocejo" ? 7 : 4} fill={TRACO} />
      )}
      {(nome === "preocupada" || nome === "tonta") && (
        <>
          <rect x={BOCA.x - 8} y={BOCA.y - 4} width="16" height="9" fill="#fdfdfd" />
          <path d={`M${BOCA.x - 7} ${BOCA.y + 1}q3.5 -4 7 0t7 0`} fill="none" stroke={TRACO} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {nome === "corada" &&
        [38, 87].map((x) => (
          <path key={x} d={`M${x - 3} 123l3 -5M${x + 2} 123l3 -5`} stroke={TRACO} strokeWidth="1.8" strokeLinecap="round" />
        ))}
    </svg>
  );
}

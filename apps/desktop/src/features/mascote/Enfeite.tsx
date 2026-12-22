/** Pequenas figuras que sobem ou giram ao redor da cabeça, em preto com contorno branco. */
export type NomeDoEnfeite = "coracoes" | "brilhos" | "estrelas" | "gota";

const FORMAS: Record<NomeDoEnfeite, string> = {
  coracoes: "M0 4C-9-2-4-9 0-4C4-9 9-2 0 4Z",
  brilhos: "M0-7L2-2L7 0L2 2L0 7L-2 2L-7 0L-2-2Z",
  estrelas: "M0-6L2-2H6L3 1L4 6L0 3L-4 6L-3 1L-6-2H-2Z",
  gota: "M0-7C3-2 5 0 5 3A5 5 0 0 1-5 3C-5 0-3-2 0-7Z",
};
/** Posições na faixa livre acima das orelhas e nas laterais (o desenho ocupa a parte de baixo). */
const LUGARES: Record<NomeDoEnfeite, [number, number][]> = {
  coracoes: [[22, 30], [60, 16], [100, 30]],
  brilhos: [[16, 36], [62, 18], [122, 62]],
  estrelas: [[30, 30], [62, 16], [94, 30]],
  gota: [[126, 66]],
};

export function Enfeite({ nome }: { nome: NomeDoEnfeite }) {
  return (
    <svg viewBox="0 0 145 145" aria-hidden="true" data-enfeite={nome} className="pointer-events-none absolute inset-0 h-full w-full">
      {LUGARES[nome].map(([x, y], indice) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path
            d={FORMAS[nome]}
            className={`enfeite enfeite-${nome}`}
            style={{ animationDelay: `${indice * 120}ms` }}
            transform="scale(1.3)"
            fill="#171717"
            stroke="#fff"
            strokeWidth="2"
            paintOrder="stroke"
          />
        </g>
      ))}
    </svg>
  );
}

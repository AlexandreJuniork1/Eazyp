import { listen } from "@tauri-apps/api/event";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { NomeDaFlecha } from "../evolucao/conquistas";
import { useEvolucao } from "../evolucao/evolucao";

/** Voo pedido pelo Rust: `de` e `ate` são frações da janela; `angulo` 0 aponta para a direita. */
export type Voo = { de: [number, number]; ate: [number, number]; angulo: number; ms: number };

/** Tempo da batida no alvo, igual ao de `.flecha-corpo` no index.css. */
export const IMPACTO_MS = 240;

/** Pontas ganhas com o uso. A ponta fica sempre em (64, 10), que é onde a flecha gira e crava. */
const PONTAS: Record<NomeDaFlecha | "comum", { d: string; cor: string; miolo?: ReactNode }> = {
  comum: { d: "M64 10L48 3L52 10L48 17Z", cor: "#171717" },
  fogo: {
    d: "M64 10C59 1 49-2 34-3C39 0 40 2 40 4C35 3 31 4 27 6C32 7 34 8 35 10C34 12 32 13 27 14C31 16 35 17 40 16C40 18 39 20 34 23C49 22 59 19 64 10Z",
    cor: "#EA580C",
    miolo: <path d="M60 10C56 5 50 4 45 4C47 6 47 7 46 8C43 8 41 9 39 10C41 11 43 12 46 12C47 13 47 14 45 16C50 16 56 15 60 10Z" fill="#FDE047" />,
  },
  estrela: { d: "M64 10L56.5 13.5L55.5 21.5L50 15.5L41.5 17L45.5 10L41.5 3L50 4.5L55.5-1.5L56.5 6.5Z", cor: "#FACC15" },
};

/** A flecha parada, sem rastro; `null` é a comum. O guarda-roupa também usa. */
export function DesenhoDaFlecha({ nome }: { nome: NomeDaFlecha | null }) {
  const ponta = PONTAS[nome ?? "comum"];
  return (
    <>
      {/* O contorno branco vai por baixo de tudo, para aparecer também em fundo escuro. */}
      {["#fff", "#171717"].map((cor, indice) => (
        <g key={cor} fill={cor} stroke={cor} strokeWidth={indice ? 0 : 4} strokeLinejoin="round">
          <path d="M8 8.5H52V11.5H8Z" />
          <path d="M1 2H9L17 10L9 18H1L7 10Z" />
          <path d={ponta.d} fill={indice ? ponta.cor : cor} />
        </g>
      ))}
      {ponta.miolo}
    </>
  );
}

/** Voo da flecha, na mesma janela do balão: sempre aberta, vazia e sem capturar o mouse. */
export function Flecha() {
  const [voo, setVoo] = useState<(Voo & { vez: number }) | null>(null);
  const [{ flecha }] = useEvolucao();

  useEffect(() => {
    // `vez` troca a chave do elemento: sem isso, um voo igual ao anterior não recomeçaria.
    const inscricao = listen<Voo>("flecha:voar", ({ payload }) =>
      setVoo((anterior) => ({ ...payload, vez: (anterior?.vez ?? 0) + 1 })),
    );
    return () => void inscricao.then((parar) => parar()).catch(console.error);
  }, []);

  // Termina por relógio, então a janela esvazia mesmo com as animações desligadas.
  useEffect(() => {
    if (!voo) return;
    const espera = setTimeout(() => setVoo(null), voo.ms + IMPACTO_MS);
    return () => clearTimeout(espera);
  }, [voo]);

  if (!voo) return null;
  // Porcentagem acompanha a janela mesmo se ela ainda estiver mudando de tamanho.
  const estilo = {
    "--de-x": `${voo.de[0] * 100}%`,
    "--de-y": `${voo.de[1] * 100}%`,
    "--voo": `${voo.ms}ms`,
    left: `${voo.ate[0] * 100}%`,
    top: `${voo.ate[1] * 100}%`,
    transform: `rotate(${voo.angulo}deg)`,
  } as CSSProperties;
  return (
    // Este ponto não tem tamanho: é a ponta da flecha, e tudo gira em volta dele.
    <div key={voo.vez} className="flecha" style={estilo} data-testid="flecha" data-ponta={flecha ?? "comum"}>
      <svg viewBox="0 0 64 20" width="64" height="20" aria-hidden="true" className="flecha-corpo">
        <g className="flecha-rastro" stroke="#171717" strokeWidth="2" strokeLinecap="round">
          <path d="M-8 10H-34M-4 4H-20M-4 16H-20" stroke="#fff" strokeWidth="4" />
          <path d="M-8 10H-34M-4 4H-20M-4 16H-20" />
        </g>
        <DesenhoDaFlecha nome={flecha} />
      </svg>
    </div>
  );
}

import { listen } from "@tauri-apps/api/event";
import { useEffect, useState, type CSSProperties } from "react";

/** Voo pedido pelo Rust: `de` e `ate` são frações da janela; `angulo` 0 aponta para a direita. */
export type Voo = { de: [number, number]; ate: [number, number]; angulo: number; ms: number };

/** Tempo da batida no alvo, igual ao de `.flecha-corpo` no index.css. */
export const IMPACTO_MS = 240;

/** Voo da flecha, na mesma janela do balão: sempre aberta, vazia e sem capturar o mouse. */
export function Flecha() {
  const [voo, setVoo] = useState<(Voo & { vez: number }) | null>(null);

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
    <div key={voo.vez} className="flecha" style={estilo} data-testid="flecha">
      <svg viewBox="0 0 64 20" width="64" height="20" aria-hidden="true" className="flecha-corpo">
        <g className="flecha-rastro" stroke="#171717" strokeWidth="2" strokeLinecap="round">
          <path d="M-8 10H-34M-4 4H-20M-4 16H-20" stroke="#fff" strokeWidth="4" />
          <path d="M-8 10H-34M-4 4H-20M-4 16H-20" />
        </g>
        {/* O contorno branco vai por baixo de tudo, para aparecer também em fundo escuro. */}
        {["#fff", "#171717"].map((cor, indice) => (
          <g key={cor} fill={cor} stroke={cor} strokeWidth={indice ? 0 : 4} strokeLinejoin="round">
            <path d="M8 8.5H52V11.5H8Z" />
            <path d="M64 10L48 3L52 10L48 17Z" />
            <path d="M1 2H9L17 10L9 18H1L7 10Z" />
          </g>
        ))}
      </svg>
    </div>
  );
}

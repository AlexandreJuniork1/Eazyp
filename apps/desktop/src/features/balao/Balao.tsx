import { listen } from "@tauri-apps/api/event";
import { useEffect, useState, type CSSProperties } from "react";

/** Largura da janela do balão, igual à de tauri.conf.json. */
const LARGURA_DA_JANELA = 240;

type Fala = { texto: string; x: number; acima: boolean };

/** Tempo na tela: cresce com a frase, até 7 segundos. */
export const duracao = (texto: string) => Math.min(3_000 + 50 * texto.length, 7_000);

/** Conteúdo da janela do balão. A janela fica sempre aberta, vazia e sem capturar o mouse. */
export function Balao() {
  const [fala, setFala] = useState<Fala | null>(null);

  useEffect(() => {
    const inscricoes = [
      listen<Fala>("balao:fala", ({ payload }) => setFala(payload)),
      listen("balao:calar", () => setFala(null)),
    ];
    return () => {
      for (const inscricao of inscricoes) inscricao.then((parar) => parar()).catch(console.error);
    };
  }, []);

  useEffect(() => {
    if (!fala) return;
    const espera = setTimeout(() => setFala(null), duracao(fala.texto));
    return () => clearTimeout(espera);
  }, [fala]);

  if (!fala) return null;
  // O balão fica centrado na raposa e, perto da borda da janela, encosta sem sair.
  const fracao = Math.min(Math.max(fala.x / LARGURA_DA_JANELA, 0.06), 0.94);
  const estilo = {
    left: `${fracao * 100}%`,
    transform: `translateX(-${fracao * 100}%)`,
    "--rabo": `${fracao * 100}%`,
  } as CSSProperties;
  return (
    <p
      key={fala.texto}
      role="status"
      style={estilo}
      className={`vidro-leitura balao ${fala.acima ? "balao-acima" : "balao-abaixo"} select-none rounded-2xl px-3 py-1.5 text-center text-[13px] leading-snug text-white`}
    >
      {fala.texto}
    </p>
  );
}

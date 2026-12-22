import { useEffect, useRef } from "react";
import { REACOES, type Reacao } from "./reacoes";

export const GESTO_MINIMO_MS = 20_000;
export const GESTO_MAXIMO_MS = 60_000;
const GESTOS: Reacao[] = [REACOES.olhar, REACOES.espreguicar, REACOES.feliz, REACOES.sacudida];

/** Enquanto a raposa está à toa, faz um gesto em intervalos irregulares. */
export function useGestos(ativo: boolean, reagir: (reacao: Reacao) => void) {
  const anterior = useRef(-1);

  useEffect(() => {
    // Quem desligou as animações no Windows não recebe gestos por conta própria.
    if (!ativo || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let espera: ReturnType<typeof setTimeout>;
    function agendar() {
      const intervalo = GESTO_MINIMO_MS + Math.random() * (GESTO_MAXIMO_MS - GESTO_MINIMO_MS);
      espera = setTimeout(() => {
        let indice = Math.floor(Math.random() * GESTOS.length) % GESTOS.length;
        if (indice === anterior.current) indice = (indice + 1) % GESTOS.length;
        anterior.current = indice;
        reagir(GESTOS[indice]!);
        agendar();
      }, intervalo);
    }
    agendar();
    return () => clearTimeout(espera);
  }, [ativo, reagir]);
}

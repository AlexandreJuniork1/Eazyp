import { useEffect, useState } from "react";

export const DURACAO_PISCADA_MS = 150;
export const INTERVALO_MINIMO_MS = 2500;
export const INTERVALO_MAXIMO_MS = 7000;

/** Alterna por um instante para os olhos fechados, em intervalos irregulares. */
export function usePiscar(ativo: boolean) {
  const [piscando, setPiscando] = useState(false);

  useEffect(() => {
    if (!ativo || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let espera: ReturnType<typeof setTimeout>;
    function agendar() {
      const intervalo =
        INTERVALO_MINIMO_MS + Math.random() * (INTERVALO_MAXIMO_MS - INTERVALO_MINIMO_MS);
      espera = setTimeout(() => {
        setPiscando(true);
        espera = setTimeout(() => {
          setPiscando(false);
          agendar();
        }, DURACAO_PISCADA_MS);
      }, intervalo);
    }
    agendar();
    return () => {
      clearTimeout(espera);
      setPiscando(false);
    };
  }, [ativo]);

  return ativo && piscando;
}

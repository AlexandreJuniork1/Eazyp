import { useCallback, useEffect, useRef, useState } from "react";
import type { Reacao } from "./reacoes";

/** Guarda a reação em curso. Termina por relógio, então funciona mesmo com animações desligadas. */
export function useReacao() {
  const [reacao, setReacao] = useState<Reacao | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  const reagir = useCallback((nova: Reacao) => {
    clearTimeout(espera.current);
    setReacao(nova);
    espera.current = setTimeout(() => setReacao(null), nova.ms);
  }, []);

  useEffect(() => () => clearTimeout(espera.current), []);

  return { reacao, reagir };
}

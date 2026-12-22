import { useEffect, useState } from "react";

export const GESTO_MINIMO_MS = 20_000;
export const GESTO_MAXIMO_MS = 60_000;
const GESTOS = ["espiar", "sacudir", "pular"];

/** Enquanto a raposa está à toa, faz um gesto em intervalos irregulares. */
export function useGestos(ativo: boolean) {
  const [gesto, setGesto] = useState("");

  useEffect(() => {
    if (!ativo) return;
    let espera: ReturnType<typeof setTimeout>;
    function agendar() {
      const intervalo = GESTO_MINIMO_MS + Math.random() * (GESTO_MAXIMO_MS - GESTO_MINIMO_MS);
      espera = setTimeout(() => {
        setGesto(GESTOS[Math.floor(Math.random() * GESTOS.length)] ?? "espiar");
        agendar();
      }, intervalo);
    }
    agendar();
    return () => {
      clearTimeout(espera);
      setGesto("");
    };
  }, [ativo]);

  return { gesto, encerrarGesto: () => setGesto("") };
}

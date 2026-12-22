import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useCallback, useEffect, useState } from "react";
import { ehEstado, type Estado } from "./estados";

export const TEMPO_PARA_DORMIR_MS = 5 * 60_000;
export const TEMPO_DO_AVISO_MS = 6_000;
const PASSAGEIROS: Estado[] = ["concluido", "alerta", "erro"];

/**
 * Controla o estado do mascote: dorme após um tempo parado e acorda com o mouse.
 * Os demais estados chegam pelo evento "mascote:estado", usado pelas operações reais.
 */
export function useEstadoMascote() {
  const [estado, setEstado] = useState<Estado>("neutro");
  // Cada interação muda este número e reinicia a contagem para dormir.
  const [atividade, setAtividade] = useState(0);

  useEffect(() => {
    if (estado !== "neutro") return;
    const espera = setTimeout(() => setEstado("dormindo"), TEMPO_PARA_DORMIR_MS);
    return () => clearTimeout(espera);
  }, [estado, atividade]);

  // Concluído, alerta e erro são avisos: depois de um tempo a raposa volta ao normal.
  useEffect(() => {
    if (!PASSAGEIROS.includes(estado)) return;
    const espera = setTimeout(() => setEstado("neutro"), TEMPO_DO_AVISO_MS);
    return () => clearTimeout(espera);
  }, [estado]);

  useEffect(() => {
    if (!isTauri()) return;
    const inscricao = listen("mascote:estado", ({ payload }) => {
      if (ehEstado(payload)) setEstado(payload);
    });
    return () => void inscricao.then((cancelar) => cancelar());
  }, []);

  const acordar = useCallback(() => {
    setAtividade((total) => total + 1);
    setEstado((atual) => (atual === "dormindo" ? "neutro" : atual));
  }, []);

  return { estado, acordar };
}

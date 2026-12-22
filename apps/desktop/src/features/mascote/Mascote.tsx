import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { ESTADOS } from "./estados";
import { Selo } from "./Selo";
import { useEstadoMascote } from "./useEstadoMascote";
import { useGestos } from "./useGestos";
import { usePiscar } from "./usePiscar";

/** Movimento mínimo para virar arraste; abaixo disso fica livre para o clique (Fase 3). */
const LIMIAR_ARRASTE_PX = 4;
/** Reações ao clique, em rodízio para não repetir a anterior. */
const REACOES = ["pular", "espiar", "sacudir"];

/** Raposa flutuante, que pode ser arrastada pela área de trabalho. */
export function Mascote() {
  const { estado, acordar } = useEstadoMascote();
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const piscando = usePiscar(estado === "neutro" || estado === "focado");
  const [reacao, setReacao] = useState("");
  const cliques = useRef(0);
  const { gesto, encerrarGesto } = useGestos(estado === "neutro");
  const { imagem, descricao, selo, movimento } = ESTADOS[estado];

  function mover(evento: PointerEvent) {
    const origem = inicio.current;
    if (!origem || evento.buttons !== 1) return;
    if (Math.hypot(evento.clientX - origem.x, evento.clientY - origem.y) < LIMIAR_ARRASTE_PX) return;
    inicio.current = null;
    if (isTauri()) getCurrentWindow().startDragging().catch(console.error);
  }

  /** Clique sem arrastar: a raposa reage e o painel abre (ou fecha). */
  function soltar(evento: PointerEvent) {
    const clicou = inicio.current !== null && evento.button === 0;
    inicio.current = null;
    if (!clicou) return;
    setReacao(REACOES[cliques.current++ % REACOES.length] ?? "pular");
    if (isTauri()) invoke("alternar_painel").catch(console.error);
  }

  /** A roda do mouse aumenta (para cima) ou diminui a raposa. */
  function girar(evento: WheelEvent) {
    acordar();
    if (!evento.deltaY || !isTauri()) return;
    invoke("ajustar_tamanho", { passos: evento.deltaY < 0 ? 1 : -1 }).catch(console.error);
  }

  return (
    <div
      className="raposa h-screen w-screen cursor-grab select-none p-[6%]"
      onPointerEnter={acordar}
      onPointerDown={(e) => {
        acordar();
        inicio.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={mover}
      onPointerUp={soltar}
      onWheel={girar}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={estado === "dormindo" ? "roncar h-full" : "respirar h-full"}>
        <div
          className={`relative h-full ${reacao || movimento || gesto}`}
          onAnimationEnd={(evento) => {
            // A troca de imagem também termina uma animação; ela não pode cortar o gesto.
            if (evento.animationName === "surgir" || evento.target !== evento.currentTarget) return;
            setReacao("");
            encerrarGesto();
          }}
        >
          <img
            key={estado}
            src={piscando ? ESTADOS.concluido.imagem : imagem}
            alt={`Raposa do Eazyp: ${descricao}`}
            draggable={false}
            className="surgir h-full w-full object-contain"
          />
          {selo && <Selo nome={selo} />}
        </div>
      </div>
    </div>
  );
}

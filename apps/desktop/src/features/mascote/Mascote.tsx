import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import { lerEvolucao, useEvolucao } from "../evolucao/evolucao";
import { Acessorio } from "./Acessorio";
import { Cara, type NomeDaCara } from "./Cara";
import { Enfeite, type NomeDoEnfeite } from "./Enfeite";
import { ESTADOS } from "./estados";
import { falar, type Assunto } from "./falas";
import { REACOES, type Reacao } from "./reacoes";
import { Selo } from "./Selo";
import { useEstadoMascote } from "./useEstadoMascote";
import { useGestos } from "./useGestos";
import { usePiscar } from "./usePiscar";
import { useReacao } from "./useReacao";

/** Movimento mínimo para virar arraste; abaixo disso fica livre para o clique. */
const LIMIAR_ARRASTE_PX = 4;
/** Reações ao clique, em rodízio para não repetir a anterior. */
const CLIQUES: Reacao[] = [REACOES.oi, REACOES.feliz, REACOES.sacudida];
/** Cinco cliques neste intervalo deixam a raposa tonta. */
const JANELA_DE_CLIQUES_MS = 3_000;
/** Vaivém do mouse sobre a raposa, sem botão, é carinho. */
const IDAS_E_VOLTAS = 4;
const JANELA_DE_CARINHO_MS = 1_500;
/** Quanto a janela precisa ficar parada para o arraste (ou a roda) ter terminado. */
const PARADA_MS = 500;
/** Quanto depois de abrir a raposa cumprimenta. */
const ESPERA_DA_SAUDACAO_MS = 4_000;
/** A conquista chega junto com o aviso do resultado: espera o balão dele sair (7 s no máximo). */
export const ESPERA_DA_CONQUISTA_MS = 7_500;
/** Inclinação máxima da cabeça na direção do mouse. */
const INCLINACAO_GRAUS = 5;

const semMovimento = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Raposa flutuante, que pode ser arrastada pela área de trabalho. */
export function Mascote() {
  const { estado, acordar } = useEstadoMascote();
  const { reacao, reagir } = useReacao();
  const [{ acessorio }] = useEvolucao();
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const cliques = useRef<number[]>([]);
  const vez = useRef(0);
  const vaivem = useRef({ x: 0, sentido: 0, trocas: [] as number[] });
  const arrastando = useRef(false);
  const assunto = useRef<Assunto | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const novidade = useRef<ReturnType<typeof setTimeout>>(undefined);
  const anterior = useRef(estado);
  const [arraste, setArraste] = useState(false);
  const [inclinacao, setInclinacao] = useState(0);
  useGestos(estado === "neutro", reagir);

  const definicao = ESTADOS[estado];
  // A reação passageira tem prioridade sobre a expressão do estado.
  const cara: NomeDaCara | null = reacao ? (reacao.cara ?? null) : definicao.cara;
  const enfeite: NomeDoEnfeite | null = reacao?.enfeite ?? definicao.enfeite;
  const olhosFechados = reacao?.olhosFechados ?? false;
  const piscando = usePiscar((estado === "neutro" || estado === "focado") && !cara && !olhosFechados);
  const imagem = piscando || cara || olhosFechados ? ESTADOS.concluido.imagem : definicao.imagem;
  const movimento = arraste ? "arrastada" : reacao?.movimento || definicao.movimento;

  /** Fala depois que o gesto termina, uma vez só. */
  function aoParar() {
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      if (arrastando.current) {
        arrastando.current = false;
        setArraste(false);
        reagir(REACOES.pouso);
      }
      if (assunto.current) void falar(assunto.current);
      assunto.current = null;
    }, PARADA_MS);
  }
  const parar = useRef(aoParar);
  parar.current = aoParar;

  useEffect(() => {
    // Espera a janela do balão carregar; antes disso a frase se perderia.
    const saudacao = setTimeout(() => void falar("inicio"), ESPERA_DA_SAUDACAO_MS);
    return () => {
      clearTimeout(saudacao);
      clearTimeout(espera.current);
      clearTimeout(novidade.current);
    };
  }, []);

  // O arraste é nativo e engole o soltar: o fim dele é quando a janela para de se mover.
  useEffect(() => {
    if (!isTauri()) return;
    const inscricao = getCurrentWindow().onMoved(() => {
      if (arrastando.current) parar.current();
    });
    return () => void inscricao.then((cancelar) => cancelar()).catch(console.error);
  }, []);

  // O painel avisa o que a pessoa está fazendo, sem mudar o estado da operação.
  useEffect(() => {
    if (!isTauri()) return;
    const inscricao = listen("mascote:reacao", ({ payload }) => {
      if (payload === "digitando") {
        acordar();
        reagir(REACOES.atenta);
      } else if (payload === "copiado") reagir(REACOES[lerEvolucao().reacao ?? "comemorar"]);
      else if (payload === "conquista") {
        reagir(REACOES.conquista);
        clearTimeout(novidade.current);
        novidade.current = setTimeout(() => void falar("conquista"), ESPERA_DA_CONQUISTA_MS);
      }
      // Sem acordar(): a espreguiçada de quem acorda tomaria o lugar do tiro.
      else if (payload === "flechada") reagir(REACOES.flechada);
    });
    return () => void inscricao.then((cancelar) => cancelar()).catch(console.error);
  }, [acordar, reagir]);

  useEffect(() => {
    const antes = anterior.current;
    anterior.current = estado;
    if (antes === estado) return;
    if (antes === "dormindo" && estado === "neutro") {
      reagir(REACOES.espreguicar);
      void falar("acordar");
    }
    if (estado === "concluido") void falar("pronto");
    if (estado === "erro") void falar("erro");
  }, [estado, reagir]);

  /** Vaivém sem botão apertado: conta as trocas de sentido. */
  function acariciar(x: number) {
    const atual = vaivem.current;
    const sentido = Math.sign(x - atual.x);
    atual.x = x;
    if (!sentido || sentido === atual.sentido) return;
    atual.sentido = sentido;
    const agora = Date.now();
    atual.trocas = [...atual.trocas.filter((t) => agora - t < JANELA_DE_CARINHO_MS), agora];
    if (atual.trocas.length <= IDAS_E_VOLTAS) return;
    atual.trocas = [];
    reagir(REACOES.carinho);
    void falar("carinho");
  }

  function mover(evento: PointerEvent) {
    if (evento.buttons === 0) {
      acariciar(evento.clientX);
      if (!semMovimento()) {
        const lado = (evento.clientX / window.innerWidth) * 2 - 1;
        setInclinacao(Math.round(lado * INCLINACAO_GRAUS));
      }
      return;
    }
    const origem = inicio.current;
    if (!origem || evento.buttons !== 1) return;
    if (Math.hypot(evento.clientX - origem.x, evento.clientY - origem.y) < LIMIAR_ARRASTE_PX) return;
    inicio.current = null;
    if (!isTauri()) return;
    arrastando.current = true;
    assunto.current = "arrastar";
    setArraste(true);
    setInclinacao(0);
    // Se a janela nem sair do lugar, o prazo encerra a pose do mesmo jeito.
    aoParar();
    getCurrentWindow().startDragging().catch(console.error);
  }

  /** Clique sem arrastar: a raposa reage e o painel abre (ou fecha). */
  function soltar(evento: PointerEvent) {
    const clicou = inicio.current !== null && evento.button === 0;
    inicio.current = null;
    if (!clicou) return;
    const agora = Date.now();
    cliques.current = [...cliques.current.filter((t) => agora - t < JANELA_DE_CLIQUES_MS), agora];
    if (cliques.current.length >= 5) {
      cliques.current = [];
      reagir(REACOES.tonta);
    } else reagir(CLIQUES[vez.current++ % CLIQUES.length]!);
    if (!isTauri()) return;
    const tonta = cliques.current.length === 0;
    // A fala vem depois de o painel abrir ou fechar: aberto, ela é recusada.
    invoke("alternar_painel")
      .then(() => (tonta ? falar("muitosCliques") : undefined))
      .catch(console.error);
  }

  /** A roda do mouse aumenta (para cima) ou diminui a raposa. */
  function girar(evento: WheelEvent) {
    acordar();
    if (!evento.deltaY || !isTauri()) return;
    const passos = evento.deltaY < 0 ? 1 : -1;
    reagir(REACOES.esticar);
    assunto.current = passos > 0 ? "aumentar" : "diminuir";
    aoParar();
    invoke("ajustar_tamanho", { passos }).catch(console.error);
  }

  return (
    <div
      className="raposa h-screen w-screen cursor-grab select-none p-[6%]"
      onPointerEnter={acordar}
      onPointerLeave={() => setInclinacao(0)}
      onPointerDown={(e) => {
        acordar();
        // Se um arraste anterior não avisou que terminou, o novo toque encerra.
        arrastando.current = false;
        setArraste(false);
        inicio.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={mover}
      onPointerUp={soltar}
      onWheel={girar}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className={`relative h-full ${estado === "dormindo" ? "roncar" : "respirar"}`}>
        <div className="olhar-mouse h-full" style={{ rotate: `${inclinacao}deg` }}>
          <div className={`relative h-full ${movimento}`}>
            <img
              key={estado}
              src={imagem}
              alt={`Raposa do Eazyp: ${definicao.descricao}`}
              draggable={false}
              className="surgir h-full w-full object-contain"
            />
            {cara && <Cara nome={cara} />}
            {acessorio && <Acessorio nome={acessorio} />}
            {enfeite && <Enfeite key={enfeite} nome={enfeite} />}
          </div>
        </div>
        {/* O selo fica fora do que gira e inclina, para não ser cortado na borda da janela. */}
        {definicao.selo && <Selo nome={definicao.selo} />}
      </div>
    </div>
  );
}

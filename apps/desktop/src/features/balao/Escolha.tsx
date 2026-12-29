import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState, type CSSProperties } from "react";

/** Largura da janela com o menu aberto, igual à de escolha.rs. */
const LARGURA_DA_JANELA = 240;
/** A posição na lista é a tecla que escolhe, registrada em escolha.rs. */
const ACOES = [
  ["prompt", "Criar prompt"],
  ["corrigir", "Corrigir"],
  ["resumir", "Resumir"],
  ["traduzir", "Traduzir"],
] as const;

type Menu = { x: number; acima: boolean };

/** Menu da Flechada. A janela não recebe foco: as teclas chegam pelo Rust, e aqui só o clique. */
export function Escolha() {
  const [menu, setMenu] = useState<Menu | null>(null);
  useEffect(() => {
    const inscricao = listen<Menu | null>("flechada:menu", ({ payload }) => setMenu(payload));
    return () => void inscricao.then((parar) => parar()).catch(console.error);
  }, []);

  if (!menu) return null;
  const responder = (acao: string | null) => () => void invoke("escolher_acao", { acao })?.catch(console.error);
  const fracao = Math.min(Math.max(menu.x / LARGURA_DA_JANELA, 0.06), 0.94);
  return (
    <div
      role="group"
      aria-label="O que eu faço com o texto?"
      style={{ left: 0, right: 0, margin: "0 6px", width: "auto", maxWidth: "none", "--rabo": `${fracao * 100}%` } as CSSProperties}
      className={`vidro-leitura balao ${menu.acima ? "balao-acima" : "balao-abaixo"} select-none rounded-2xl p-2 text-[13px] text-white`}
    >
      {ACOES.map(([acao, nome], indice) => (
        <button
          key={acao}
          type="button"
          onClick={responder(acao)}
          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-white/20"
        >
          <kbd className="rounded-md bg-white px-2 font-sans font-semibold text-neutral-900">{indice + 1}</kbd>
          {nome}
        </button>
      ))}
      <button
        type="button"
        onClick={responder(null)}
        className="mt-1 w-full border-t border-white/20 px-2 pt-1.5 text-left text-xs text-white/80 hover:text-white"
      >
        Esc desiste
      </button>
    </div>
  );
}

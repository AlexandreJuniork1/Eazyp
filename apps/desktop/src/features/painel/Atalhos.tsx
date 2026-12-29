import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { escolherTecla, teclasDaFlechada, type Teclas } from "./ia";

const FIXOS = [
  ["Abrir o campo", "Ctrl+Shift+Espaço"],
  ["Criar o prompt", "Enter"],
  ["Pular linha", "Shift+Enter"],
  ["Fechar", "Esc"],
  ["Falar em vez de digitar", "Win+H"],
];

const Tecla = ({ children }: { children: string }) => (
  <kbd className="shrink-0 whitespace-nowrap rounded-md bg-white px-2 py-0.5 font-sans font-semibold text-neutral-900">
    {children}
  </kbd>
);

/** Todas as teclas do Eazyp. Só a da Flechada pode ser trocada. */
export function Atalhos() {
  const [teclas, setTeclas] = useState<Teclas | null>(null);
  const [erro, setErro] = useState("");

  // A lista mora no Rust, e a tecla também muda pelo ícone perto do relógio: lê ao abrir.
  useEffect(() => {
    if (!isTauri()) return;
    teclasDaFlechada()
      .then(setTeclas)
      .catch((falha) => setErro(String(falha)));
  }, []);

  async function trocar(id: string) {
    setErro("");
    try {
      await escolherTecla(id);
      setTeclas((antes) => antes && { ...antes, atual: id });
    } catch (falha) {
      setErro(String(falha));
    }
  }

  const atual = teclas?.opcoes.find(([id]) => id === teclas.atual)?.[1];
  return (
    <section aria-labelledby="titulo-da-tela">
      <h2 id="titulo-da-tela" tabIndex={-1} className="mb-2 text-base font-semibold">
        Atalhos
      </h2>
      <div className="space-y-1.5 border-t border-white/20 py-2">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold">Flechada</span>
          {atual && <Tecla>{atual}</Tecla>}
        </div>
        <p className="text-xs text-white/80">
          Selecione um texto em outro programa, aperte e escolha: criar prompt, corrigir, resumir ou traduzir.
        </p>
        {teclas && (
          <label className="flex items-center justify-between gap-3 text-xs">
            Trocar tecla
            <select
              value={teclas.atual}
              onChange={(evento) => void trocar(evento.target.value)}
              className="campo-vidro rounded-lg px-2 py-1"
            >
              {teclas.opcoes.map(([id, nome]) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
        )}
        {erro && (
          <p role="alert" className="font-semibold">
            {erro}
          </p>
        )}
      </div>
      <dl>
        {FIXOS.map(([nome, tecla]) => (
          <div key={nome} className="flex items-center justify-between gap-3 border-t border-white/20 py-2">
            <dt>{nome}</dt>
            <dd>
              <Tecla>{tecla}</Tecla>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

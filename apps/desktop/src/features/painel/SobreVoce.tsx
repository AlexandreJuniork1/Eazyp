import { useEffect, useRef, useState } from "react";
import { CHAVE_SOBRE, dadoSensivel, lerSobre, LIMITE_SOBRE } from "./formulario";

/** Quem a pessoa é e como gosta das respostas. Fica neste computador e acompanha cada pedido. */
export function SobreVoce() {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState(lerSobre);
  const [salvo, setSalvo] = useState(lerSobre);
  const [aviso, setAviso] = useState("");
  const [alerta, setAlerta] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const corrigir = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (aberto) campo.current?.focus();
  }, [aberto]);

  // O aviso pede uma decisão e recebe o foco.
  useEffect(() => {
    if (alerta) corrigir.current?.focus();
  }, [alerta]);

  // O botão acionado pode sumir ou desligar: o foco volta sempre ao campo.
  function guardar(novo: string) {
    if (novo) localStorage.setItem(CHAVE_SOBRE, novo);
    else localStorage.removeItem(CHAVE_SOBRE);
    setTexto(novo);
    setSalvo(novo);
    setAlerta(null);
    setAviso(novo ? "Salvo." : "Apagado.");
    campo.current?.focus();
  }

  function salvar() {
    const limpo = texto.trim();
    const dado = dadoSensivel(limpo);
    if (!dado) return guardar(limpo);
    setAviso("");
    setAlerta(dado);
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => {
          setAberto(!aberto);
          setAlerta(null);
          setAviso("");
        }}
        className="text-xs text-white/80 underline hover:text-white"
      >
        Sobre você
      </button>
      {aberto && (
        <div className="space-y-2 rounded-lg border border-white/20 p-2">
          <label htmlFor="sobre" className="block">
            Quem é você e como gosta das respostas?
          </label>
          <textarea
            ref={campo}
            id="sobre"
            rows={3}
            maxLength={LIMITE_SOBRE}
            aria-describedby="sobre-onde-fica"
            placeholder="Ex.: Sou professora de história. Gosto de respostas curtas e com exemplos."
            value={texto}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setAlerta(null); // o texto avisado mudou
              setAviso("");
            }}
            className="campo-vidro w-full resize-none rounded-lg p-2 placeholder:text-white/70"
          />
          <p id="sobre-onde-fica" className="text-xs text-white/80">
            Fica salvo neste computador e vai para a IA junto com cada pedido. Até {LIMITE_SOBRE} caracteres.
          </p>
          {alerta ? (
            <div
              role="alertdialog"
              aria-label="Dado pessoal no texto"
              aria-describedby="sobre-aviso-de-dado"
              className="space-y-2"
            >
              <p id="sobre-aviso-de-dado" className="font-semibold">
                O texto parece ter {alerta}. Ele vai para o provedor de IA em cada pedido.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => guardar(texto.trim())} className="botao-vidro rounded-lg px-3 py-1">
                  Salvar assim mesmo
                </button>
                <button
                  ref={corrigir}
                  type="button"
                  onClick={() => {
                    setAlerta(null);
                    campo.current?.focus();
                  }}
                  className="botao-vidro rounded-lg px-3 py-1"
                >
                  Corrigir
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!texto.trim()}
                onClick={salvar}
                className="botao-vidro rounded-lg px-3 py-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Salvar
              </button>
              <button
                type="button"
                disabled={!texto && !salvo}
                onClick={() => guardar("")}
                className="botao-vidro rounded-lg px-3 py-1 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Apagar
              </button>
            </div>
          )}
          <p aria-live="polite" className="text-xs">
            {aviso}
          </p>
        </div>
      )}
    </div>
  );
}

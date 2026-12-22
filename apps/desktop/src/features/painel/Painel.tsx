import { zodResolver } from "@hookform/resolvers/zod";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Configuracao } from "./Configuracao";
import { esquema, LIMITE_PROMPT, OPCOES, type Pedido } from "./formulario";
import {
  acharModelo,
  acharProvedor,
  avisarMascote,
  melhorar,
  mensagemDeErro,
  temChave,
  type Resposta,
} from "./ia";
import { Resultado } from "./Resultado";

const CAMPO =
  "w-full resize-none rounded-lg border border-neutral-600 bg-neutral-900 p-2 placeholder:text-neutral-500 focus:border-blue-500 aria-invalid:border-red-400";

type Situacao = { texto: string; erro?: boolean };

/** Painel de prompts: envia o pedido à IA e mostra o resultado. */
export function Painel() {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [ajuste, setAjuste] = useState("");
  const [configurando, setConfigurando] = useState(false);
  const [chaveSalva, setChaveSalva] = useState(false);
  const [provedor, setProvedor] = useState(() => acharProvedor(localStorage.getItem("provedor")));
  const [modelo, setModelo] = useState(() => acharModelo(provedor, localStorage.getItem("modelo")));
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Pedido>({
    resolver: zodResolver(esquema),
    defaultValues: { prompt: "", opcoes: [] },
  });

  const fimRef = useRef<HTMLDivElement>(null);
  const situacaoRef = useRef<HTMLParagraphElement>(null);

  // Leva a tela até o que acabou de chegar: o resultado ou o erro.
  useEffect(() => {
    if (resposta) fimRef.current?.scrollIntoView?.({ block: "start" });
  }, [resposta]);
  useEffect(() => {
    if (situacao?.erro) situacaoRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [situacao]);

  // A janela fica pequena até haver o que mostrar: resultado ou configuração.
  const alto = configurando || !!resposta;
  useEffect(() => {
    if (isTauri()) invoke("ajustar_painel", { alto })?.catch(console.error);
  }, [alto]);

  // Esc esconde o painel; o que foi digitado continua ali na próxima abertura.
  useEffect(() => {
    function fechar(evento: KeyboardEvent) {
      if (evento.key === "Escape" && isTauri()) getCurrentWindow().hide().catch(console.error);
    }
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, []);

  useEffect(() => {
    if (!isTauri()) return;
    temChave(provedor.id)
      .then((tem) => {
        setChaveSalva(tem);
        if (!tem) setConfigurando(true); // sem chave não há o que fazer: já mostra onde pôr
      })
      .catch(console.error);
  }, [provedor]);

  useEffect(() => {
    if (!ocupado) return;
    setSegundos(0);
    const relogio = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(relogio);
  }, [ocupado]);

  function mudarProvedor(id: string) {
    const novo = acharProvedor(id);
    setChaveSalva(false);
    setProvedor(novo);
    localStorage.setItem("provedor", novo.id);
    mudarModelo(acharModelo(novo, null));
  }

  function mudarModelo(novo: string) {
    setModelo(novo);
    localStorage.setItem("modelo", novo); // só a preferência; a chave nunca fica aqui
  }

  async function pedir(pedido: Pedido, extra: { anterior?: string; ajuste?: string } = {}) {
    setOcupado(true);
    setSituacao({ texto: "Gerando o seu prompt." });
    avisarMascote("processando");
    // Pedido novo não mostra o resultado do anterior; num ajuste, a versão atual continua na tela.
    if (!extra.anterior) setResposta(null);
    try {
      const nova = await melhorar({ ...pedido, ...extra, provedor: provedor.id, modelo });
      setResposta(nova);
      setAjuste("");
      setSituacao({ texto: "Pronto." });
      avisarMascote("concluido");
    } catch (falha) {
      setSituacao({ texto: mensagemDeErro(falha), erro: true });
      avisarMascote("erro");
    } finally {
      setOcupado(false);
    }
  }

  const refazer = (textoDoAjuste?: string) =>
    handleSubmit((pedido) =>
      pedir(pedido, { anterior: resposta?.prompt_melhorado, ajuste: textoDoAjuste }),
    )();

  return (
    <main className="painel h-screen overflow-y-auto bg-neutral-950 p-3 text-sm text-neutral-100">
      {configurando && (
        <>
          <button type="button" onClick={() => setConfigurando(false)} className="mb-2 text-xs text-blue-300 underline">
            Voltar ao pedido
          </button>
          <Configuracao
            temChave={chaveSalva}
            provedor={provedor}
            modelo={modelo}
            aoMudarProvedor={mudarProvedor}
            aoMudarModelo={mudarModelo}
            aoMudarChave={(tem) => {
              setChaveSalva(tem);
              if (tem) setConfigurando(false);
            }}
          />
        </>
      )}

      <div hidden={configurando}>
        <form
          onSubmit={handleSubmit((pedido) => pedir(pedido))}
          onChange={() => setSituacao(null)}
          noValidate
          className="space-y-2"
        >
          <textarea
            id="prompt"
            rows={3}
            maxLength={LIMITE_PROMPT}
            autoFocus
            aria-label="Seu pedido"
            aria-describedby={errors.prompt ? "prompt-erro" : undefined}
            aria-invalid={!!errors.prompt}
            placeholder="O que você quer? Ex.: um app para barbearia"
            className={CAMPO}
            {...register("prompt")}
          />
          {errors.prompt && (
            <p id="prompt-erro" role="alert" className="text-red-400">
              {errors.prompt.message}
            </p>
          )}

          <div role="group" aria-label="Estilo" className="flex flex-wrap gap-1.5">
            {OPCOES.map((opcao) => (
              <label key={opcao} className="cursor-pointer">
                <input type="checkbox" value={opcao} className="peer sr-only" {...register("opcoes")} />
                <span className="block rounded-full border border-neutral-600 px-2.5 py-1 text-xs text-neutral-300 peer-checked:border-blue-500 peer-checked:bg-blue-500/20 peer-checked:text-blue-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-400">
                  {opcao}
                </span>
              </label>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={ocupado}
              className="flex-1 rounded-lg bg-blue-500 py-2 font-semibold text-neutral-950 hover:bg-blue-400 disabled:cursor-wait disabled:opacity-60"
            >
              {ocupado ? `Gerando... ${segundos}s` : "Gerar"}
            </button>
            <button
              type="button"
              aria-label="Configuração da IA"
              title="Configuração da IA"
              onClick={() => setConfigurando(true)}
              className="rounded-lg border border-neutral-600 px-2.5 text-neutral-400 hover:border-blue-500 hover:text-neutral-100"
            >
              <Settings size={18} aria-hidden />
            </button>
          </div>
        </form>
        <p
          ref={situacaoRef}
          role="status"
          className={`mt-2 break-words ${situacao?.erro ? "text-red-400" : "text-neutral-400"}`}
        >
          {situacao?.texto}
        </p>

        {resposta && (
          <div ref={fimRef} className="mt-2 space-y-3">
            <Resultado key={resposta.prompt_melhorado} texto={resposta.prompt_melhorado} />
            {/* Um campo e um botão: vazio pede outra versão, preenchido aplica o ajuste. */}
            <div className="flex gap-2">
              <input
                aria-label="Ajuste"
                placeholder="Quer mudar algo?"
                maxLength={1000}
                value={ajuste}
                onChange={(e) => setAjuste(e.target.value)}
                className={CAMPO}
              />
              <button
                type="button"
                disabled={ocupado}
                onClick={() => refazer(ajuste)}
                className="shrink-0 rounded-lg border border-neutral-600 px-3 hover:border-blue-500 disabled:cursor-wait disabled:opacity-50"
              >
                {ocupado ? `${segundos}s` : ajuste.trim() ? "Ajustar" : "Refazer"}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

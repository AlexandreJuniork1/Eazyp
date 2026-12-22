import { zodResolver } from "@hookform/resolvers/zod";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ArrowUp, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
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
  "w-full rounded-lg border border-white/30 bg-black/20 p-2 placeholder:text-white/70 focus:border-white";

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
    control,
    formState: { errors },
  } = useForm<Pedido>({
    resolver: zodResolver(esquema),
    defaultValues: { prompt: "", opcoes: [] },
  });

  const rascunho = useWatch({ control, name: "prompt" });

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
    <main className="painel flex h-screen flex-col gap-2 overflow-hidden p-2 text-sm text-white">
      {/* Só o campo e a seta. O resto aparece quando há o que mostrar. */}
      <form
        onSubmit={handleSubmit((pedido) => pedir(pedido))}
        onChange={() => setSituacao(null)}
        noValidate
        hidden={configurando}
        className="space-y-2"
      >
        <div
          data-tauri-drag-region
          className="vidro flex items-end gap-1 rounded-3xl p-1.5"
        >
          <textarea
            id="prompt"
            rows={1}
            maxLength={LIMITE_PROMPT}
            autoFocus
            aria-label="Seu pedido"
            aria-describedby={errors.prompt ? "prompt-erro" : undefined}
            aria-invalid={!!errors.prompt}
            placeholder="Ex.: um app para barbearia"
            onKeyDown={(evento) => {
              // Enter envia, como num chat; Shift+Enter pula linha.
              if (evento.key === "Enter" && !evento.shiftKey) {
                evento.preventDefault();
                evento.currentTarget.form?.requestSubmit();
              }
            }}
            className="field-sizing-content max-h-20 min-w-0 flex-1 resize-none bg-transparent px-2.5 py-1.5 outline-none placeholder:text-white/80"
            {...register("prompt")}
          />
          <button
            type="button"
            aria-label="Configuração da IA"
            title="Configuração da IA"
            onClick={() => setConfigurando(true)}
            className="rounded-full p-2 text-white/80 hover:bg-white/20 hover:text-white"
          >
            <Settings size={16} aria-hidden />
          </button>
          <button
            type="submit"
            disabled={ocupado}
            aria-label={ocupado ? `Gerando... ${segundos}s` : "Gerar"}
            title="Gerar (Enter)"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/50 bg-white/20 text-xs hover:bg-white/35 disabled:cursor-wait disabled:opacity-60"
          >
            {ocupado ? `${segundos}s` : <ArrowUp size={18} aria-hidden />}
          </button>
        </div>
        {errors.prompt && (
          <p id="prompt-erro" role="alert" className="vidro w-fit rounded-full px-3 py-1">
            {errors.prompt.message}
          </p>
        )}
        <div role="group" aria-label="Estilo" hidden={!rascunho} className="flex flex-wrap gap-1.5">
          {OPCOES.map((opcao) => (
            <label key={opcao} className="cursor-pointer">
              <input type="checkbox" value={opcao} className="peer sr-only" {...register("opcoes")} />
              <span className="vidro block rounded-full px-2.5 py-1 text-xs peer-checked:!bg-white peer-checked:!text-neutral-900 peer-checked:[text-shadow:none] peer-focus-visible:outline-2 peer-focus-visible:outline-white">
                {opcao}
              </span>
            </label>
          ))}
        </div>
      </form>

      <p
        role="status"
        className={
          !situacao || situacao.texto === "Pronto."
            ? "sr-only"
            : `vidro break-words rounded-2xl px-3 py-1.5 ${situacao.erro ? "font-semibold" : ""}`
        }
      >
        {situacao?.texto}
      </p>

      {(configurando || resposta) && (
        <div className="vidro-leitura min-h-0 overflow-y-auto rounded-2xl p-3">
          {configurando ? (
            <>
              <button type="button" onClick={() => setConfigurando(false)} className="mb-2 text-xs underline">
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
          ) : (
            resposta && (
              <div className="space-y-3">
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
                className="shrink-0 rounded-lg border border-white/40 px-3 hover:border-white disabled:cursor-wait disabled:opacity-50"
              >
                {ocupado ? `${segundos}s` : ajuste.trim() ? "Ajustar" : "Refazer"}
              </button>
            </div>
              </div>
            )
          )}
        </div>
      )}
    </main>
  );
}

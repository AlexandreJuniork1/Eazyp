import { zodResolver } from "@hookform/resolvers/zod";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { ArrowUp, Settings, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Configuracao } from "./Configuracao";
import {
  dadoSensivel,
  esquema,
  EXEMPLOS,
  EXTRAS,
  LIMITE_PROMPT,
  OPCOES,
  type Pedido,
} from "./formulario";
import {
  acharModelo,
  acharProvedor,
  avisarMascote,
  cancelar,
  melhorar,
  mensagemDeErro,
  reagirMascote,
  temChave,
  type Resposta,
} from "./ia";
import { Resultado } from "./Resultado";

const CAMPO = "campo-vidro w-full rounded-lg p-2 placeholder:text-white/70";
/** A raposa é avisada da digitação no máximo uma vez neste intervalo. */
const AVISO_DE_DIGITACAO_MS = 2_000;

type Situacao = { texto: string; erro?: boolean };
type Resultante = { resposta: Resposta; pedido: Pedido; antes?: Resposta };
type Extra = { anterior?: string; ajuste?: string };

/** Painel de prompts: envia o pedido à IA e mostra o resultado. */
export function Painel() {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  // O resultado anda junto com o pedido que o gerou: Refazer não depende do que está no campo.
  const [resultado, setResultado] = useState<Resultante | null>(null);
  // Trava imediata: o estado `ocupado` só vale na próxima renderização, e cada chamada é paga.
  const emAndamento = useRef(false);
  const inicio = useRef(0);
  const digitouEm = useRef(0);
  const conteudo = useRef<HTMLDivElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [ajuste, setAjuste] = useState("");
  const ultimo = useRef<[Pedido, Extra] | null>(null);
  const [maisAjustes, setMaisAjustes] = useState(false);
  // Exemplos e dica de voz são para quem está começando: somem depois do primeiro prompt.
  const [novato, setNovato] = useState(() => !localStorage.getItem("ja_gerou"));
  const [alerta, setAlerta] = useState<{ dado: string; enviar: () => void } | null>(null);
  const [configurando, setConfigurando] = useState(false);
  const [chaveSalva, setChaveSalva] = useState(false);
  const [provedor, setProvedor] = useState(() => acharProvedor(localStorage.getItem("provedor")));
  const [modelo, setModelo] = useState(() => acharModelo(provedor, localStorage.getItem("modelo")));
  const {
    register,
    handleSubmit,
    control,
    reset,
    getValues,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<Pedido>({
    resolver: zodResolver(esquema),
    defaultValues: { prompt: "", opcoes: [] },
  });

  const rascunho = useWatch({ control, name: "prompt" });
  const marcadas = useWatch({ control, name: "opcoes" });
  const extrasMarcados = EXTRAS.filter((extra) => marcadas?.includes(extra)).length;

  // A janela acompanha a altura do conteúdo: nada cortado e nenhuma área vazia sobre a tela.
  useEffect(() => {
    const alvo = conteudo.current;
    if (!isTauri() || !alvo) return;
    // Os 16px são o respiro do <main> em volta do conteúdo.
    const medir = () =>
      invoke("ajustar_painel", { altura: Math.ceil(alvo.offsetHeight) + 16 })?.catch(console.error);
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(alvo);
    return () => observador.disconnect();
  }, []);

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

  // Aberto pelo atalho ou pela raposa: o cursor já fica no campo.
  useEffect(() => {
    if (!isTauri()) return;
    const ouvindo = listen("painel:aberto", () => setFocus("prompt"));
    return () => {
      ouvindo.then((parar) => parar()).catch(console.error);
    };
  }, [setFocus]);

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

  // CPF, cartão ou telefone no texto: pergunta antes de mandar para o provedor.
  function pedir(pedido: Pedido, extra: Extra = {}) {
    const dado = dadoSensivel(`${pedido.prompt} ${extra.ajuste ?? ""}`);
    if (!dado) return void enviar(pedido, extra);
    setAlerta({ dado, enviar: () => void enviar(pedido, extra) });
  }

  async function enviar(pedido: Pedido, extra: Extra) {
    if (emAndamento.current) return;
    setAlerta(null);
    ultimo.current = [pedido, extra];
    emAndamento.current = true;
    inicio.current = Date.now();
    const guardado = resultado;
    setOcupado(true);
    setSituacao({ texto: "Gerando o seu prompt..." });
    avisarMascote("processando");
    // Pedido novo não mostra o resultado do anterior; num ajuste, a versão atual continua na tela.
    if (!extra.anterior) setResultado(null);
    try {
      const nova = await melhorar({ ...pedido, ...extra, provedor: provedor.id, modelo });
      setResultado({ resposta: nova, pedido, antes: extra.anterior ? guardado?.resposta : undefined });
      localStorage.setItem("ja_gerou", "1");
      setNovato(false);
      setAjuste("");
      setSituacao({ texto: "Pronto." });
      avisarMascote("concluido");
    } catch (falha) {
      setResultado(guardado); // o que já foi pago não se perde por causa de um erro
      // Desistir não é erro: volta ao que estava antes, sem alarme.
      const desistiu = String(falha) === "cancelado";
      setSituacao(desistiu ? null : { texto: mensagemDeErro(falha), erro: true });
      avisarMascote(desistiu ? "neutro" : "erro");
    } finally {
      emAndamento.current = false;
      setOcupado(false);
    }
  }

  function desistir() {
    // Um clique duplo na seta cairia aqui e jogaria fora o pedido recém-enviado.
    if (Date.now() - inicio.current < 500) return;
    cancelar()?.catch(console.error);
    setFocus("prompt"); // o X some: o cursor volta ao campo
  }

  // Usa o texto que gerou o resultado; os botões de estilo valem como estão agora.
  function refazer(textoDoAjuste?: string) {
    if (!resultado) return;
    pedir(
      { prompt: resultado.pedido.prompt, opcoes: getValues("opcoes") },
      { anterior: resultado.resposta.prompt_melhorado, ajuste: textoDoAjuste },
    );
  }

  // Troca entre a versão atual e a anterior, sem gastar outra chamada.
  function voltar() {
    setResultado((r) => (r?.antes ? { ...r, resposta: r.antes, antes: r.resposta } : r));
  }

  function usarExemplo(exemplo: string) {
    setValue("prompt", exemplo);
    setFocus("prompt");
  }

  const chip = (opcao: string) => (
    <label key={opcao} className="cursor-pointer">
      <input type="checkbox" value={opcao} className="peer sr-only" {...register("opcoes")} />
      <span className="vidro block rounded-full px-2.5 py-1 text-xs peer-checked:!border-white peer-checked:!bg-neutral-900/80 peer-checked:font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-white">
        {opcao}
      </span>
    </label>
  );

  // Fecha o resultado e volta ao campo limpo, sem apagar um texto novo já digitado.
  function fechar() {
    if (getValues("prompt").trim() === resultado?.pedido.prompt) reset();
    setResultado(null);
    setSituacao(null);
    setAjuste("");
    setFocus("prompt");
  }

  return (
    <main data-tauri-drag-region className="painel h-screen overflow-y-auto p-2 text-sm text-white">
      {/* Altura natural: é ela que define o tamanho da janela. */}
      <div ref={conteudo} data-tauri-drag-region className="flex flex-col gap-2">
      {/* Só o campo e a seta. O resto aparece quando há o que mostrar. */}
      <form
        onSubmit={handleSubmit((pedido) => pedir(pedido))}
        onChange={() => {
          // Digitar durante a geração não apaga o status da espera.
          if (!emAndamento.current) setSituacao(null);
          setAlerta(null);
          if (Date.now() - digitouEm.current < AVISO_DE_DIGITACAO_MS) return;
          digitouEm.current = Date.now();
          reagirMascote("digitando");
        }}
        noValidate
        hidden={configurando}
        data-tauri-drag-region
        className="space-y-2"
      >
        <div
          data-tauri-drag-region
          className="vidro barra group flex items-end gap-1 rounded-3xl p-1.5 pl-4"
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
            className="field-sizing-content max-h-20 min-w-0 flex-1 resize-none bg-transparent py-1.5 pr-2.5 outline-none placeholder:text-white/80"
            {...register("prompt")}
          />
          <button
            type="button"
            aria-label="Configuração da IA"
            title="Configuração da IA"
            onClick={() => setConfigurando(true)}
            // Discreta até o mouse ou o teclado chegarem: em repouso ficam o campo e a seta.
            className="rounded-full p-2 text-white opacity-30 transition-opacity hover:bg-white/20 focus-visible:opacity-100 group-hover:opacity-90"
          >
            <Settings size={16} aria-hidden />
          </button>
          {/* Botões separados: trocar o tipo no mesmo elemento reenviaria o pedido no clique. */}
          {ocupado ? (
            <button
              key="cancelar"
              type="button"
              onClick={desistir}
              aria-label={`Cancelar (${segundos}s)`}
              title={`Cancelar (${segundos}s)`}
              className="botao-vidro flex size-8 shrink-0 items-center justify-center rounded-full"
            >
              <X size={18} aria-hidden />
            </button>
          ) : (
            <button
              key="gerar"
              type="submit"
              aria-label="Gerar"
              title="Gerar (Enter)"
              className="botao-vidro flex size-8 shrink-0 items-center justify-center rounded-full"
            >
              <ArrowUp size={18} aria-hidden />
            </button>
          )}
        </div>
        {errors.prompt && (
          <p id="prompt-erro" role="alert" className="vidro w-fit rounded-full px-3 py-1">
            {errors.prompt.message}
          </p>
        )}
        <div
          role="group"
          aria-label="Estilo"
          hidden={!rascunho}
          data-tauri-drag-region
          className="entrar flex flex-wrap gap-1.5"
        >
          {OPCOES.map(chip)}
          <button
            type="button"
            aria-expanded={maisAjustes}
            onClick={() => setMaisAjustes((aberto) => !aberto)}
            className="vidro rounded-full px-2.5 py-1 text-xs"
          >
            {maisAjustes ? "Menos ajustes" : extrasMarcados ? `Mais ajustes (${extrasMarcados})` : "Mais ajustes"}
          </button>
          {/* Fechados continuam na tela escondida, para não perder o que foi marcado. */}
          <div hidden={!maisAjustes} className="flex w-full flex-wrap gap-1.5">
            {EXTRAS.map(chip)}
          </div>
        </div>
        {novato && !rascunho && !resultado && (
          <div data-tauri-drag-region className="entrar flex flex-wrap gap-1.5">
            {EXEMPLOS.map((exemplo) => (
              <button
                key={exemplo}
                type="button"
                onClick={() => usarExemplo(exemplo)}
                className="vidro rounded-full px-2.5 py-1 text-xs"
              >
                {exemplo}
              </button>
            ))}
            <p className="vidro rounded-full px-2.5 py-1 text-xs">Prefere falar? Aperte Win+H.</p>
          </div>
        )}
      </form>

      <p
        role="status"
        className={
          !situacao || situacao.texto === "Pronto."
            ? "sr-only"
            : `vidro entrar break-words rounded-2xl px-3 py-1.5 ${situacao.erro ? "font-semibold" : ""}`
        }
      >
        {situacao?.erro && <TriangleAlert size={14} aria-hidden className="mr-1.5 inline align-[-2px]" />}
        {situacao?.texto}
      </p>

      {situacao?.erro && !configurando && (
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => ultimo.current && enviar(...ultimo.current)}
            className="vidro rounded-full px-3 py-1 text-xs"
          >
            Tentar de novo
          </button>
          {situacao.texto.includes("chave") && (
            <button type="button" onClick={() => setConfigurando(true)} className="vidro rounded-full px-3 py-1 text-xs">
              Ver a chave
            </button>
          )}
        </div>
      )}

      {alerta && !configurando && (
        <div role="alert" className="vidro-leitura entrar space-y-2 rounded-2xl p-3">
          <p>O texto parece ter {alerta.dado}. Ele vai para o provedor de IA.</p>
          <div className="flex gap-2">
            <button type="button" onClick={alerta.enviar} className="botao-vidro rounded-lg px-3 py-1">
              Enviar assim mesmo
            </button>
            <button
              type="button"
              onClick={() => {
                setAlerta(null);
                setFocus("prompt");
              }}
              className="botao-vidro rounded-lg px-3 py-1"
            >
              Corrigir
            </button>
          </div>
        </div>
      )}

      {(configurando || resultado) && (
        <div data-tauri-drag-region className="vidro-leitura entrar relative rounded-2xl p-3">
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
            resultado && (
              <div data-tauri-drag-region className="space-y-3">
                {/* Desligado enquanto gera: a resposta em voo reabriria o cartão. */}
                <button
                  type="button"
                  aria-label="Fechar resultado"
                  title="Fechar"
                  disabled={ocupado}
                  onClick={fechar}
                  className="absolute right-2 top-2 rounded-full p-1 text-white/70 hover:bg-white/20 hover:text-white disabled:opacity-40"
                >
                  <X size={16} aria-hidden />
                </button>
                <Resultado
                  key={resultado.resposta.prompt_melhorado}
                  texto={resultado.resposta.prompt_melhorado}
                />
                {resultado.antes && (
                  <button type="button" disabled={ocupado} onClick={voltar} className="text-xs underline">
                    Voltar à versão anterior
                  </button>
                )}
            {/* Um campo e um botão: vazio pede outra versão, preenchido aplica o ajuste. */}
            <div className="flex gap-2">
              <input
                aria-label="Ajuste"
                placeholder="Quer mudar algo?"
                maxLength={1000}
                value={ajuste}
                onChange={(e) => setAjuste(e.target.value)}
                onKeyDown={(e) => {
                  // Enter só envia com texto: sem querer, um Enter vazio faria outra chamada paga.
                  if (e.key === "Enter" && ajuste.trim()) {
                    e.preventDefault();
                    refazer(ajuste);
                  }
                }}
                className={CAMPO}
              />
              <button
                type="button"
                disabled={ocupado}
                onClick={() => refazer(ajuste)}
                className="botao-vidro shrink-0 rounded-lg px-3 disabled:cursor-wait disabled:opacity-50"
              >
                {ocupado ? `${segundos}s` : ajuste.trim() ? "Ajustar" : "Refazer"}
              </button>
            </div>
              </div>
            )
          )}
        </div>
      )}
      </div>
    </main>
  );
}

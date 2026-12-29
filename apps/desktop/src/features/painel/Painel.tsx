import { zodResolver } from "@hookform/resolvers/zod";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { ArrowUp, Keyboard, ScanEye, Settings, TriangleAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { contarPrompt } from "../evolucao/evolucao";
import { GuardaRoupa } from "../evolucao/GuardaRoupa";
import { Abas, type Aba } from "./Abas";
import { Atalhos } from "./Atalhos";
import { Atualizacao } from "./Atualizacao";
import { Configuracao } from "./Configuracao";
import {
  dadoSensivel,
  esquema,
  EXTRAS,
  lerSobre,
  LIMITE_PROMPT,
  OPCOES,
  type Pedido,
} from "./formulario";
import {
  acharModelo,
  acharProvedor,
  avisarMascote,
  cancelar,
  colarFlechada,
  esconderPainel,
  melhorar,
  mensagemDeErro,
  mostrarPainel,
  recortar,
  reagirMascote,
  temChave,
  type Acao,
  type Alvo,
  type Resposta,
} from "./ia";
import { Imagem, IMAGEM_PRONTA, PEDIDO_DA_IMAGEM } from "./Imagem";
import { Resultado } from "./Resultado";
import { SobreVoce } from "./SobreVoce";

const CAMPO = "campo-vidro w-full rounded-lg p-2 placeholder:text-white/70";
/** A raposa é avisada da digitação no máximo uma vez neste intervalo. */
const AVISO_DE_DIGITACAO_MS = 2_000;

/** Corrigido ou traduzido, o texto guarda os espaços e linhas que tinha nas pontas. */
function noLugar({ acao, texto }: Alvo, novo: string) {
  if (criaPrompt(acao)) return novo;
  return texto.slice(0, texto.indexOf(texto.trim())) + novo.trim() + texto.slice(texto.trimEnd().length);
}

type Situacao = { texto: string; erro?: boolean };
type Resultante = { resposta: Resposta; pedido: Pedido; antes?: Resposta; imagem?: string; acao?: Acao };
type Extra = { anterior?: string; ajuste?: string; imagem?: string; acao?: Acao };

/** Sem ação é o pedido feito no painel, que sempre cria um prompt. */
const criaPrompt = (acao?: Acao) => !acao || acao === "prompt";

/** Avisa a quem usa teclado ou leitor de tela que a tela mudou. */
const focarTela = () =>
  document.querySelector<HTMLElement>('#titulo-da-tela, [role="tab"][aria-selected="true"]')?.focus();

/** Painel de prompts: envia o pedido à IA e mostra o resultado. */
export function Painel() {
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  // O resultado anda junto com o pedido que o gerou: Refazer não depende do que está no campo.
  const [resultado, setResultado] = useState<Resultante | null>(null);
  // Trava imediata: o estado `ocupado` só vale na próxima renderização, e cada chamada é paga.
  const emAndamento = useRef(false);
  const flechando = useRef(false);
  const inicio = useRef(0);
  const digitouEm = useRef(0);
  const conteudo = useRef<HTMLDivElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [ajuste, setAjuste] = useState("");
  // Só a do campo; a que gerou o resultado anda com ele.
  const [imagem, setImagem] = useState<string>();
  const ultimo = useRef<[Pedido, Extra] | null>(null);
  const [maisAjustes, setMaisAjustes] = useState(false);
  // Guarda o pedido, não uma função: enviar usa o provedor e o modelo de agora.
  const [alerta, setAlerta] = useState<{ dado: string; pedido: Pedido; extra: Extra; flechada?: boolean } | null>(null);
  const campoAjuste = useRef<HTMLInputElement>(null);
  const corrigir = useRef<HTMLButtonElement>(null);
  // O que está aberto no lugar do pedido; `null` é o próprio pedido.
  const [tela, setTela] = useState<Aba | "atalhos" | null>(null);
  const configurando = tela !== null;
  // Fechar a engrenagem não desmonta as abas: guarda qual mostrar.
  const aba = tela === null || tela === "atalhos" ? "ia" : tela;
  const [chaveSalva, setChaveSalva] = useState(false);
  const [provedor, setProvedor] = useState(() => acharProvedor(localStorage.getItem("provedor")));
  const [modelo, setModelo] = useState(() => acharModelo(provedor, localStorage.getItem("modelo")));
  const {
    register,
    handleSubmit,
    control,
    reset,
    getValues,
    setFocus,
    setValue,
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
      if (evento.key === "Escape" && isTauri()) esconderPainel()?.catch(console.error);
    }
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, []);

  useEffect(() => {
    if (!isTauri()) return;
    temChave(provedor.id)
      .then((tem) => {
        setChaveSalva(tem);
        if (!tem) setTela("ia"); // sem chave não há o que fazer: já mostra onde pôr
      })
      .catch(console.error);
  }, [provedor]);

  // O aviso pede uma decisão e recebe o foco. Sem aviso, fechar a configuração o devolve ao
  // pedido; um efeito só, porque `setFocus` é adiado e tomaria o foco do aviso.
  const estavaConfigurando = useRef(false);
  useEffect(() => {
    const fechou = estavaConfigurando.current && !configurando;
    estavaConfigurando.current = configurando;
    if (configurando) return focarTela();
    if (alerta) corrigir.current?.focus();
    else if (fechou) setFocus("prompt");
  }, [alerta, configurando, setFocus]);

  // Aberto pelo atalho ou pela raposa: o cursor já fica no campo.
  useEffect(() => {
    if (!isTauri()) return;
    const ouvindo = listen("painel:aberto", () => {
      if (corrigir.current) corrigir.current.focus();
      else if (estavaConfigurando.current) focarTela();
      else setFocus("prompt");
    });
    return () => {
      ouvindo.then((parar) => parar()).catch(console.error);
    };
  }, [setFocus]);

  // Flechada: o texto veio da seleção de outro programa, e o painel costuma estar escondido.
  function flechar(alvo: Alvo) {
    if (emAndamento.current) return;
    const abrir = () => void mostrarPainel()?.catch(console.error);
    if (!chaveSalva) {
      setTela("ia");
      return abrir();
    }
    setTela(null); // aberta, ela esconderia o resultado e os avisos
    // Os estilos são de prompts: não valem para corrigir, resumir ou traduzir.
    const pedido = { prompt: alvo.texto.trim(), opcoes: criaPrompt(alvo.acao) ? getValues("opcoes") : [] };
    const extra = { acao: alvo.acao };
    const dado = dadoSensivel(pedido.prompt);
    if (!dado) return void enviar(pedido, extra, alvo);
    // Decidir exige o painel, que tira o foco do texto: o resultado fica aqui, para copiar.
    if (criaPrompt(alvo.acao) && !getValues("prompt").trim()) setValue("prompt", pedido.prompt);
    setAlerta({ dado, pedido, extra, flechada: true });
    abrir();
  }
  // O ouvinte é registrado uma vez; por aqui ele alcança o provedor e o modelo de agora.
  const aoFlechar = useRef(flechar);
  const aoDesistir = useRef(desistir);
  useEffect(() => {
    aoFlechar.current = flechar;
    aoDesistir.current = desistir;
  });
  useEffect(() => {
    if (!isTauri()) return;
    const inscricoes = [
      listen<Alvo>("flechada:pedido", ({ payload }) => aoFlechar.current(payload)),
      // A mesma tecla desiste, mas só da flechada: uma geração do painel não é dela.
      listen("flechada:cancelar", () => {
        if (flechando.current) aoDesistir.current();
      }),
    ];
    return () => {
      for (const inscricao of inscricoes) inscricao.then((parar) => parar()).catch(console.error);
    };
  }, []);

  useEffect(() => {
    if (!ocupado) return;
    setSegundos(0);
    const relogio = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(relogio);
  }, [ocupado]);

  function mudarProvedor(id: string) {
    setAlerta(null);
    const novo = acharProvedor(id);
    setChaveSalva(false);
    setProvedor(novo);
    localStorage.setItem("provedor", novo.id);
    mudarModelo(acharModelo(novo, null));
  }

  function mudarModelo(novo: string) {
    setAlerta(null); // o aviso era sobre o envio ao provedor anterior
    setModelo(novo);
    localStorage.setItem("modelo", novo); // só a preferência; a chave nunca fica aqui
  }

  // CPF, cartão ou telefone no texto: pergunta antes de mandar para o provedor.
  function pedir(pedido: Pedido, extra: Extra = {}) {
    const dado = dadoSensivel(`${pedido.prompt} ${extra.ajuste ?? ""}`);
    if (!dado) return void enviar(pedido, extra);
    setAlerta({ dado, pedido, extra });
  }

  async function enviar(pedido: Pedido, extra: Extra, alvo?: Alvo) {
    if (emAndamento.current) return;
    setAlerta(null);
    // O botão acionado some ou muda: sem isto o foco cai no fundo da janela.
    if (document.activeElement !== campoAjuste.current) setFocus("prompt");
    ultimo.current = [pedido, extra];
    emAndamento.current = true;
    flechando.current = !!alvo;
    inicio.current = Date.now();
    const guardado = resultado;
    setOcupado(true);
    setSituacao({ texto: criaPrompt(extra.acao) ? "Gerando o seu prompt..." : "Preparando o seu texto..." });
    avisarMascote("processando");
    // Pedido novo não mostra o resultado do anterior; num ajuste, a versão atual continua na tela.
    if (!extra.anterior) setResultado(null);
    try {
      // Lido na hora: "Tentar de novo" não reenvia um perfil já apagado.
      const sobre = (criaPrompt(extra.acao) && lerSobre()) || undefined;
      const nova = await melhorar({ ...pedido, ...extra, sobre, provedor: provedor.id, modelo });
      setResultado({
        resposta: nova,
        pedido,
        antes: extra.anterior ? guardado?.resposta : undefined,
        imagem: extra.imagem,
        acao: extra.acao,
      });
      // Num ajuste, o que foi digitado durante a espera fica.
      setAjuste((atual) => (extra.anterior && atual !== (extra.ajuste ?? "") ? atual : ""));
      // Antes de colar: a flecha recém-ganha já sai neste tiro.
      const ganha = contarPrompt();
      setSituacao({ texto: ganha ? `Pronto. A raposa ganhou: ${ganha.nome}.` : "Pronto." });
      // Na flechada quem conta o fim é o Rust, que sabe se deu para colar.
      if (alvo) await colarFlechada(alvo, noLugar(alvo, nova.prompt_melhorado)).catch(console.error);
      else avisarMascote("concluido");
      if (ganha) reagirMascote("conquista");
    } catch (falha) {
      setResultado(guardado); // o que já foi pago não se perde por causa de um erro
      // Desistir não é erro: volta ao que estava antes, sem alarme.
      const desistiu = String(falha) === "cancelado";
      setSituacao(desistiu ? null : { texto: mensagemDeErro(falha), erro: true });
      avisarMascote(desistiu ? "neutro" : "erro");
    } finally {
      emAndamento.current = false;
      flechando.current = false;
      setOcupado(false);
    }
  }

  async function marcarTela() {
    try {
      const nova = await recortar();
      if (nova) trocarImagem(nova);
    } catch (falha) {
      setSituacao({ texto: String(falha) }); // sem "Tentar de novo", que reenviaria o pedido
    }
  }

  // Um aviso ou um erro na tela era sobre o envio com a imagem anterior.
  function trocarImagem(nova?: string) {
    setImagem(nova);
    setAlerta(null);
    setSituacao(nova ? { texto: IMAGEM_PRONTA } : null);
    ultimo.current = null;
    setFocus("prompt"); // o botão em uso pode ter sumido
    if (nova) return;
    // Tirar descarta de verdade: nem Refazer a manda de novo.
    setResultado((r) => r && { ...r, imagem: undefined });
    if (getValues("prompt") === PEDIDO_DA_IMAGEM) setValue("prompt", "");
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
    const { pedido, resposta, imagem, acao } = resultado;
    pedir(
      { prompt: pedido.prompt, opcoes: criaPrompt(acao) ? getValues("opcoes") : [] },
      { anterior: resposta.prompt_melhorado, ajuste: textoDoAjuste, imagem, acao },
    );
  }

  // Troca entre a versão atual e a anterior, sem gastar outra chamada.
  function voltar() {
    setResultado((r) => (r?.antes ? { ...r, resposta: r.antes, antes: r.resposta } : r));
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
    // Uma imagem nova, ainda não enviada, fica como o texto novo.
    if (imagem === resultado?.imagem) setImagem(undefined);
    ultimo.current = null;
    setResultado(null);
    setSituacao(null);
    setAjuste("");
    setAlerta(null);
    // `setFocus` não acha o campo logo depois de um `reset()`.
    document.getElementById("prompt")?.focus();
  }

  return (
    <main data-tauri-drag-region className="painel h-screen overflow-y-auto p-2 text-sm text-white">
      {/* Altura natural: é ela que define o tamanho da janela. */}
      <div ref={conteudo} data-tauri-drag-region className="flex flex-col gap-2">
      {/* Só o campo e a seta. O resto aparece quando há o que mostrar. */}
      <form
        onSubmit={(evento) => {
          if (imagem && !getValues("prompt").trim()) setValue("prompt", PEDIDO_DA_IMAGEM);
          return handleSubmit((pedido) => pedir(pedido, { imagem }))(evento);
        }}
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
            placeholder="O que você precisa?"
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
            aria-label="Marcar um pedaço da tela"
            title="Marcar um pedaço da tela"
            disabled={ocupado}
            onClick={marcarTela}
            className="rounded-full p-2 text-white opacity-30 transition-opacity hover:bg-white/20 focus-visible:opacity-100 group-hover:opacity-90"
          >
            <ScanEye size={16} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Atalhos"
            title="Atalhos"
            onClick={() => setTela("atalhos")}
            className="rounded-full p-2 text-white opacity-30 transition-opacity hover:bg-white/20 focus-visible:opacity-100 group-hover:opacity-90"
          >
            <Keyboard size={16} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Configurações"
            title="Configurações"
            // Sem chave nada funciona: ela vem antes das roupinhas.
            onClick={() => setTela(chaveSalva ? "roupinhas" : "ia")}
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
              aria-label="Cancelar"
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
        {imagem && <Imagem imagem={imagem} ocupado={ocupado} gemini={provedor.id === "gemini"} aoTirar={() => trocarImagem()} />}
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
      </form>

      <p
        role="status"
        className={
          !situacao || ["Pronto.", "Chave salva.", IMAGEM_PRONTA].includes(situacao.texto)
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
            <button type="button" onClick={() => setTela("ia")} className="vidro rounded-full px-3 py-1 text-xs">
              Ver a chave
            </button>
          )}
        </div>
      )}

      {alerta && !configurando && (
        <div
          role="alertdialog"
          aria-label="Dado pessoal no texto"
          aria-describedby="aviso-de-dado"
          className="vidro-leitura entrar space-y-2 rounded-2xl p-3"
        >
          <p id="aviso-de-dado">
            O texto {alerta.flechada && "que você selecionou "}parece ter {alerta.dado}. Ele vai para o provedor de IA.
            {alerta.flechada && " Se enviar, o resultado aparece aqui, para você copiar."}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => enviar(alerta.pedido, alerta.extra)}
              className="botao-vidro rounded-lg px-3 py-1"
            >
              Enviar assim mesmo
            </button>
            <button
              ref={corrigir}
              type="button"
              onClick={() => {
                setAlerta(null);
                if (dadoSensivel(alerta.extra.ajuste ?? "")) campoAjuste.current?.focus();
                else setFocus("prompt");
              }}
              className="botao-vidro rounded-lg px-3 py-1"
            >
              {criaPrompt(alerta.extra.acao) ? "Corrigir" : "Não enviar"}
            </button>
          </div>
        </div>
      )}

      <div hidden={!configurando} data-tauri-drag-region className="vidro-leitura entrar rounded-2xl p-3">
        <button type="button" onClick={() => setTela(null)} className="mb-2 text-xs underline">
          Voltar ao pedido
        </button>
        {tela === "atalhos" && <Atalhos />}
        {/* Sempre montadas: uma flechada fecha a engrenagem, e o que foi digitado não pode sumir. */}
        <div hidden={tela === "atalhos"}>
          <Abas aba={aba} aoMudar={setTela}>
            {{
              roupinhas: <GuardaRoupa />,
              sobre: <SobreVoce />,
              ia: (
                <Configuracao
                  temChave={chaveSalva}
                  provedor={provedor}
                  modelo={modelo}
                  aoMudarProvedor={mudarProvedor}
                  aoMudarModelo={mudarModelo}
                  aoSalvarChave={() => setChaveSalva(true)}
                  aoMudarChave={(tem) => {
                    setChaveSalva(tem);
                    if (!tem) return;
                    // Quem já foi para outra tela durante o teste continua nela.
                    setTela((onde) => (onde === "ia" ? null : onde));
                    // Só para o leitor de tela; um erro ou uma geração em andamento continuam na tela.
                    setSituacao((atual) =>
                      !atual || atual.texto.startsWith("Pronto.") ? { texto: "Chave salva." } : atual,
                    );
                  }}
                />
              ),
            }}
          </Abas>
        </div>
      </div>

      {!configurando && resultado && (
        <div data-tauri-drag-region className="vidro-leitura entrar relative rounded-2xl p-3">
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
                  prompt={criaPrompt(resultado.acao)}
                />
                {resultado.antes && (
                  <button type="button" disabled={ocupado} onClick={voltar} className="text-xs underline">
                    Voltar à versão anterior
                  </button>
                )}
            {/* Um campo e um botão: vazio pede outra versão, preenchido aplica o ajuste. */}
            <div className="flex gap-2">
              <input
                ref={campoAjuste}
                aria-label="Ajuste"
                placeholder="Quer mudar algo?"
                maxLength={1000}
                value={ajuste}
                onChange={(e) => {
                  setAjuste(e.target.value);
                  setAlerta(null); // o texto avisado mudou
                }}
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
                aria-label={ocupado ? "Gerando" : undefined}
                onClick={() => refazer(ajuste)}
                className="botao-vidro shrink-0 rounded-lg px-3 disabled:cursor-wait disabled:opacity-50"
              >
                {ocupado ? `${segundos}s` : ajuste.trim() ? "Ajustar" : "Refazer"}
              </button>
            </div>
              </div>
        </div>
      )}
      <Atualizacao />
      </div>
    </main>
  );
}

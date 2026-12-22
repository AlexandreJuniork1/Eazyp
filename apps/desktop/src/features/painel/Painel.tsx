import { zodResolver } from "@hookform/resolvers/zod";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Settings } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Configuracao } from "./Configuracao";
import { esquema, LIMITE_OBJETIVO, LIMITE_PROMPT, OPCOES, type Pedido } from "./formulario";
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

const EXEMPLO = { objetivo: "Vender mais cortes na barbearia", prompt: "faz um post pro instagram" };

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
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<Pedido>({
    resolver: zodResolver(esquema),
    defaultValues: { objetivo: "", prompt: "", opcoes: [] },
  });

  const [objetivo, rascunho] = useWatch({ control, name: ["objetivo", "prompt"] });
  const fimRef = useRef<HTMLDivElement>(null);
  const situacaoRef = useRef<HTMLParagraphElement>(null);

  // Leva a tela até o que acabou de chegar: o resultado ou o erro.
  useEffect(() => {
    if (resposta) fimRef.current?.scrollIntoView?.({ block: "start" });
  }, [resposta]);
  useEffect(() => {
    if (situacao?.erro) situacaoRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [situacao]);

  function verExemplo() {
    setValue("objetivo", EXEMPLO.objetivo);
    setValue("prompt", EXEMPLO.prompt);
    clearErrors();
    setSituacao(null);
  }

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
    setSituacao({ texto: "Melhorando o seu pedido. Costuma levar alguns segundos." });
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
    <main className="painel h-screen overflow-y-auto bg-neutral-950 p-4 text-sm text-neutral-100">
      <header className="mb-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">Eazyp</h1>
          <button
            type="button"
            aria-label="Configuração da IA"
            aria-expanded={configurando}
            title="Configuração da IA"
            onClick={() => setConfigurando((aberta) => !aberta)}
            className="rounded-md p-1 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
          >
            <Settings size={18} aria-hidden />
          </button>
        </div>
        <p className="text-neutral-400">Transforma o seu pedido simples num pedido caprichado para a IA.</p>
      </header>

      {configurando && (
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
      )}

      <div hidden={configurando}>
        <form
          onSubmit={handleSubmit((pedido) => pedir(pedido))}
          onChange={() => setSituacao(null)}
          noValidate
          className="space-y-3"
        >
          <div>
            <label htmlFor="objetivo" className="block font-semibold">
              Seu objetivo
            </label>
            <p id="objetivo-ajuda" className="mb-1 text-xs text-neutral-400">
              O resultado que você quer alcançar.
            </p>
            <textarea
              id="objetivo"
              rows={2}
              maxLength={LIMITE_OBJETIVO}
              autoFocus
              aria-describedby={errors.objetivo ? "objetivo-ajuda objetivo-erro" : "objetivo-ajuda"}
              aria-invalid={!!errors.objetivo}
              placeholder={`Ex.: ${EXEMPLO.objetivo}`}
              className={CAMPO}
              {...register("objetivo")}
            />
            {errors.objetivo && (
              <p id="objetivo-erro" role="alert" className="text-red-400">
                {errors.objetivo.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prompt" className="block font-semibold">
              Seu pedido para a IA
            </label>
            <p id="prompt-ajuda" className="mb-1 text-xs text-neutral-400">
              Escreva do seu jeito, como pediria à IA.
            </p>
            <textarea
              id="prompt"
              rows={4}
              maxLength={LIMITE_PROMPT}
              aria-describedby={errors.prompt ? "prompt-ajuda prompt-erro" : "prompt-ajuda"}
              aria-invalid={!!errors.prompt}
              placeholder={`Ex.: ${EXEMPLO.prompt}`}
              className={CAMPO}
              {...register("prompt")}
            />
            {errors.prompt && (
              <p id="prompt-erro" role="alert" className="text-red-400">
                {errors.prompt.message}
              </p>
            )}
            {/* Só com os campos vazios, para nunca apagar o que a pessoa escreveu. */}
            {!objetivo && !rascunho && (
              <button type="button" onClick={verExemplo} className="text-xs text-blue-300 underline">
                Ver exemplo
              </button>
            )}
          </div>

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

          <button
            type="submit"
            disabled={ocupado}
            className="w-full rounded-lg bg-blue-500 py-2.5 font-semibold text-neutral-950 hover:bg-blue-400 disabled:cursor-wait disabled:opacity-60"
          >
            {ocupado ? `Melhorando... ${segundos}s` : "Melhorar meu pedido"}
          </button>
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
            {resposta.perguntas.length > 0 && (
              <div className="text-neutral-400">
                <p>Para ficar ainda melhor, responda no campo abaixo:</p>
                <ul aria-label="Perguntas" className="list-disc pl-5">
                  {resposta.perguntas.map((pergunta) => (
                    <li key={pergunta}>{pergunta}</li>
                  ))}
                </ul>
              </div>
            )}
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

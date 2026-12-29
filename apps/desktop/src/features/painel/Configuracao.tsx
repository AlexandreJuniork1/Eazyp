import { CircleCheck, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  abrirSite,
  melhorar,
  mensagemDeErro,
  PROVEDORES,
  removerChave,
  salvarChave,
  type Provedor,
} from "./ia";

type Props = {
  temChave: boolean;
  provedor: Provedor;
  modelo: string;
  aoMudarProvedor: (id: string) => void;
  aoMudarModelo: (modelo: string) => void;
  /** A chave foi guardada, antes do teste: a tela continua aberta. */
  aoSalvarChave: () => void;
  aoMudarChave: (tem: boolean) => void;
};

/** Endereço mostrado na tela, para quem preferir digitar no navegador. */
const PAGINA_DA_CHAVE: Record<Provedor["id"], string> = {
  gemini: "aistudio.google.com/apikey",
  openai: "platform.openai.com",
  anthropic: "platform.claude.com",
};

const SELECAO = "campo-vidro w-full rounded-lg p-2";

function Passo({ numero, children }: { numero: number; children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span
        aria-hidden
        className="botao-vidro flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
      >
        {numero}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">{children}</div>
    </li>
  );
}

/** Chave, provedor e modelo. A chave vai para o Windows e não volta para a tela. */
export function Configuracao(props: Props) {
  const { temChave, provedor, modelo, aoMudarProvedor, aoMudarModelo, aoSalvarChave, aoMudarChave } = props;
  const [chave, setChave] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [testando, setTestando] = useState(false);
  // Quem já usa outro provedor vê a lista aberta, para saber onde está e como voltar.
  const [outros, setOutros] = useState(provedor.id !== "gemini");
  // Com a chave salva, os passos só aparecem para trocá-la.
  const [trocando, setTrocando] = useState(false);
  const passos = !temChave || trocando;
  const gemini = provedor.id === "gemini";
  // Se o provedor mudar enquanto a chave é salva, a resposta atrasada não vale para o novo.
  const atual = useRef(provedor.id);
  useEffect(() => {
    atual.current = provedor.id;
  }, [provedor.id]);
  // Fechada a configuração, a resposta atrasada também não vale: outra instância pode estar aberta.
  const montado = useRef(false);
  const vigente = (dono: string) => montado.current && atual.current === dono;
  const campoChave = useRef<HTMLInputElement>(null);
  // O campo pode só existir na próxima renderização.
  const focarChave = useRef(false);
  useEffect(() => {
    if (!focarChave.current || !campoChave.current) return;
    focarChave.current = false;
    campoChave.current.focus();
  });

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  async function aplicar(acao: () => Promise<void>, tem: boolean) {
    setErro(null);
    const dono = provedor.id;
    try {
      await acao();
      if (!vigente(dono)) return;
      setChave("");
      // O botão "Remover chave" some: o foco vai para onde se cola a próxima.
      focarChave.current = !tem;
      setTrocando(false);
      aoMudarChave(tem);
    } catch (falha) {
      if (vigente(dono)) setErro(mensagemDeErro(falha));
    }
  }

  // Guarda e já faz uma geração pequena: o problema aparece aqui, não no primeiro pedido.
  async function salvarETestar(limpa: string) {
    await salvarChave(provedor.id, limpa);
    if (vigente(provedor.id)) {
      setTrocando(true); // os passos ficam até o teste terminar
      aoSalvarChave();
    }
    setTestando(true);
    try {
      await melhorar({ prompt: "teste", opcoes: [], provedor: provedor.id, modelo });
    } catch (falha) {
      throw `A chave foi salva, mas o teste falhou. ${mensagemDeErro(falha)}`;
    } finally {
      setTestando(false);
    }
  }

  async function abrirPagina() {
    setErro(null);
    try {
      await abrirSite(provedor.id);
    } catch {
      setErro(`Não consegui abrir o navegador. Digite ${PAGINA_DA_CHAVE[provedor.id]} nele.`);
    }
  }

  function salvar(evento: FormEvent) {
    evento.preventDefault();
    const limpa = chave.trim(); // colar costuma trazer espaço ou quebra de linha junto
    if (limpa) aplicar(() => salvarETestar(limpa), true);
  }

  return (
    <section aria-label="Configuração da IA" className="space-y-3">
      <p aria-live="polite" className="sr-only">
        {testando ? "Testando a chave..." : ""}
      </p>
      <div>
        <h2 className="flex items-center gap-1.5 text-base font-semibold">
          {temChave && !trocando && <CircleCheck size={18} aria-hidden />}
          {trocando ? "Trocar a chave" : temChave ? "Tudo certo, a IA está ligada" : gemini ? "Comece em 3 passos (grátis)" : "Comece em 3 passos"}
        </h2>
        {!temChave && (
          <p className="text-white/80">
            A chave é uma senha que liga o Eazyp ao {provedor.nome}.{" "}
            <button
              type="button"
              aria-expanded={outros}
              onClick={() => setOutros((aberto) => !aberto)}
              className="underline hover:text-white"
            >
              Usar outra IA
            </button>
          </p>
        )}
      </div>

      {(temChave ? !trocando : outros) && (
        <div className="space-y-2 rounded-lg border border-white/20 p-2">
          <label className="block space-y-1">
            <span>IA em uso</span>
            <select
              value={provedor.id}
              onChange={(evento) => {
                setChave(""); // a chave digitada não pode ir para o outro provedor
                setErro(null);
                setOutros(true); // sem chave no novo, a lista continua aberta
                aoMudarProvedor(evento.target.value);
              }}
              className={SELECAO}
            >
              {PROVEDORES.map(({ id, nome }) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span>Modelo</span>
            <select value={modelo} onChange={(evento) => aoMudarModelo(evento.target.value)} className={SELECAO}>
              {provedor.modelos.map(({ id, nome }) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {passos && (
        <form onSubmit={salvar}>
          <ol className="space-y-3">
            <Passo numero={1}>
              <p>Abra a página da chave.</p>
              <button
                type="button"
                onClick={abrirPagina}
                className="botao-vidro flex w-full items-center justify-center gap-2 rounded-lg py-2 font-semibold"
              >
                <ExternalLink size={16} aria-hidden />
                Abrir página da chave
              </button>
              <p className="select-all break-all text-xs text-white/80">{PAGINA_DA_CHAVE[provedor.id]}</p>
            </Passo>
            <Passo numero={2}>
              <p>
                {gemini ? "Entre com sua conta Google, clique em " : "Entre na sua conta e clique em "}
                <strong>{gemini ? "Create API key (Criar chave de API)" : "criar chave"}</strong> e copie o código.
              </p>
            </Passo>
            <Passo numero={3}>
              <label htmlFor="chave" className="block">
                Cole a chave aqui
              </label>
              <input
                ref={campoChave}
                id="chave"
                type="password"
                autoComplete="off"
                value={chave}
                onChange={(evento) => setChave(evento.target.value)}
                className={SELECAO}
              />
              <button
                type="submit"
                disabled={!chave.trim() || testando}
                className="botao-vidro w-full rounded-lg py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {testando ? "Testando a chave..." : "Salvar chave"}
              </button>
            </Passo>
          </ol>
        </form>
      )}

      {erro && (
        <p role="alert" className="font-semibold">
          {erro}
        </p>
      )}
      <p className="text-xs text-white/80">{provedor.aviso}</p>
      {temChave && (
        <div className="flex justify-between gap-3">
          <button
            type="button"
            aria-expanded={trocando}
            // Fechar no meio do teste esconderia o andamento dele.
            disabled={testando}
            onClick={() => {
              focarChave.current = !trocando;
              setTrocando(!trocando);
            }}
            className="botao-vidro rounded-lg px-3 py-1 disabled:cursor-wait disabled:opacity-50"
          >
            Trocar chave
          </button>
          <button
            type="button"
            // Durante o teste, o sucesso dele marcaria como salva a chave recém-removida.
            disabled={testando}
            onClick={() => aplicar(() => removerChave(provedor.id), false)}
            className="text-xs text-white/80 underline hover:text-white disabled:cursor-wait disabled:opacity-50"
          >
            Remover chave
          </button>
        </div>
      )}

    </section>
  );
}

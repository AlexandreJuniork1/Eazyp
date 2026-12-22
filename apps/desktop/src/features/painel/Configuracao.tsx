import { ExternalLink } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { abrirSite, mensagemDeErro, PROVEDORES, removerChave, salvarChave, type Provedor } from "./ia";

type Props = {
  temChave: boolean;
  provedor: Provedor;
  modelo: string;
  aoMudarProvedor: (id: string) => void;
  aoMudarModelo: (modelo: string) => void;
  aoMudarChave: (tem: boolean) => void;
};

/** Endereço mostrado na tela, para quem preferir digitar no navegador. */
const PAGINA_DA_CHAVE: Record<Provedor["id"], string> = {
  gemini: "aistudio.google.com/apikey",
  openai: "platform.openai.com",
  anthropic: "platform.claude.com",
};

const SELECAO = "w-full rounded-lg border border-neutral-600 bg-neutral-900 p-2";

function Passo({ numero, children }: { numero: number; children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span
        aria-hidden
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-neutral-950"
      >
        {numero}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">{children}</div>
    </li>
  );
}

/** Chave, provedor e modelo. A chave vai para o Windows e não volta para a tela. */
export function Configuracao(props: Props) {
  const { temChave, provedor, modelo, aoMudarProvedor, aoMudarModelo, aoMudarChave } = props;
  const [chave, setChave] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  // Quem já usa outro provedor vê a lista aberta, para saber onde está e como voltar.
  const [outros, setOutros] = useState(provedor.id !== "gemini");
  const gemini = provedor.id === "gemini";
  // Se o provedor mudar enquanto a chave é salva, a resposta atrasada não vale para o novo.
  const atual = useRef(provedor.id);
  atual.current = provedor.id;

  async function aplicar(acao: () => Promise<void>, tem: boolean) {
    setErro(null);
    const dono = provedor.id;
    try {
      await acao();
      if (atual.current !== dono) return;
      setChave("");
      aoMudarChave(tem);
    } catch (falha) {
      if (atual.current === dono) setErro(mensagemDeErro(falha));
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
    if (limpa) aplicar(() => salvarChave(provedor.id, limpa), true);
  }

  return (
    <section aria-label="Configuração da IA" className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">
          {temChave ? "Sua chave está salva" : gemini ? "Comece em 3 passos (grátis)" : "Comece em 3 passos"}
        </h2>
        <p className="text-neutral-400">
          {temChave
            ? `Usando ${provedor.nome}. Para trocar a chave, siga os passos.`
            : `A chave é uma senha que liga o Eazyp ao ${provedor.nome}.`}
        </p>
      </div>

      <form onSubmit={salvar}>
        <ol className="space-y-3">
          <Passo numero={1}>
            <p>Abra a página da chave.</p>
            <button
              type="button"
              onClick={abrirPagina}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-500 py-2 font-semibold text-blue-300 hover:bg-blue-500/10"
            >
              <ExternalLink size={16} aria-hidden />
              Abrir página da chave
            </button>
            <p className="select-all break-all text-xs text-neutral-400">{PAGINA_DA_CHAVE[provedor.id]}</p>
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
              id="chave"
              type="password"
              autoComplete="off"
              value={chave}
              onChange={(evento) => setChave(evento.target.value)}
              className={SELECAO}
            />
            <button
              type="submit"
              disabled={!chave.trim()}
              className="w-full rounded-lg bg-blue-500 py-2 font-semibold text-neutral-950 hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Salvar chave
            </button>
          </Passo>
        </ol>
      </form>

      {erro && (
        <p role="alert" className="text-red-400">
          {erro}
        </p>
      )}
      <p className="text-xs text-neutral-400">{provedor.aviso}</p>

      <div className="flex justify-between gap-3 text-xs text-neutral-400">
        <button
          type="button"
          aria-expanded={outros}
          onClick={() => setOutros((aberto) => !aberto)}
          className="underline hover:text-neutral-100"
        >
          Outros provedores
        </button>
        {temChave && (
          <button
            type="button"
            onClick={() => aplicar(() => removerChave(provedor.id), false)}
            className="underline hover:text-neutral-100"
          >
            Remover chave
          </button>
        )}
      </div>

      {outros && (
        <div className="space-y-2 rounded-lg border border-neutral-800 p-2">
          <label className="block space-y-1">
            <span>Provedor</span>
            <select
              value={provedor.id}
              onChange={(evento) => {
                setChave(""); // a chave digitada não pode ir para o outro provedor
                setErro(null);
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
    </section>
  );
}

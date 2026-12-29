import { TriangleAlert, X } from "lucide-react";

/** Pedido usado quando a pessoa manda só a imagem. */
export const PEDIDO_DA_IMAGEM = "Me ajude com o que aparece nesta imagem";
const AVISO = "Esta imagem vai para o provedor de IA. Confira se não tem senha ou dado pessoal.";
/** Só para o leitor de tela: o foco fica no campo, longe da miniatura. */
export const IMAGEM_PRONTA = `Imagem marcada. ${AVISO}`;

type Props = { imagem: string; ocupado: boolean; gemini: boolean; aoTirar: () => void };

/** Miniatura do pedaço da tela, com o aviso de para onde ele vai. */
export function Imagem({ imagem, ocupado, gemini, aoTirar }: Props) {
  return (
    <div role="group" aria-label="Imagem do pedido" className="vidro entrar flex items-center gap-2 rounded-2xl p-2">
      <img
        src={`data:image/png;base64,${imagem}`}
        alt="Pedaço da tela que você marcou"
        draggable={false}
        className="h-14 w-20 shrink-0 rounded-lg bg-black/30 object-contain"
      />
      <div className="min-w-0 flex-1 text-xs">
        <p className="font-semibold">
          <TriangleAlert size={14} aria-hidden className="mr-1 inline align-[-2px]" />
          {AVISO}
        </p>
        {gemini && <p className="mt-1">No plano gratuito do Gemini, o Google pode ler o que você envia.</p>}
      </div>
      {/* Desligado enquanto gera: a imagem já foi enviada. */}
      <button
        type="button"
        aria-label="Tirar a imagem"
        title="Tirar a imagem"
        disabled={ocupado}
        onClick={aoTirar}
        className="shrink-0 self-start rounded-full p-1 hover:bg-white/20 disabled:opacity-40"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}

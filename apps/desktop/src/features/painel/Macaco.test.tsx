import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIMITE_OBJETIVO, LIMITE_PROMPT } from "./formulario";
import { melhorar, salvarChave, temChave } from "./ia";
import { Painel } from "./Painel";

const tauri = vi.hoisted(() => ({ ligado: false, esconder: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({ isTauri: () => tauri.ligado, invoke: vi.fn() }));
vi.mock("@tauri-apps/api/window", () => ({ getCurrentWindow: () => ({ hide: tauri.esconder }) }));
vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  melhorar: vi.fn(),
  temChave: vi.fn(),
  avisarMascote: vi.fn(),
  salvarChave: vi.fn(),
  removerChave: vi.fn(),
  abrirSite: vi.fn(),
}));

const RESPOSTA = { prompt_melhorado: "Desenvolva...", perguntas: ["Qual o público?"] };

beforeEach(() => {
  tauri.ligado = false;
  tauri.esconder.mockResolvedValue(undefined);
  vi.mocked(temChave).mockResolvedValue(true);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  localStorage.clear();
});

const botao = (nome: string | RegExp) => screen.getByRole("button", { name: nome }) as HTMLButtonElement;
const campo = (rotulo: string | RegExp) => screen.getByLabelText(rotulo) as HTMLTextAreaElement;
const escrever = (rotulo: string | RegExp, valor: string) =>
  fireEvent.change(campo(rotulo), { target: { value: valor } });
const clicar = async (nome: string | RegExp) => {
  await act(async () => {
    fireEvent.click(botao(nome));
  });
};
const preencher = (objetivo = "Vender mais", prompt = "faz um post") => {
  escrever("Seu objetivo", objetivo);
  escrever("Seu pedido para a IA", prompt);
};
const enviar = () => clicar("Melhorar meu pedido");

describe("Macaco no painel", () => {
  it("clique repetido enquanto roda faz um só pedido", async () => {
    vi.mocked(melhorar).mockReturnValue(new Promise(() => {}));
    render(<Painel />);
    preencher();
    await enviar();
    for (let i = 0; i < 5; i++) await clicar(/Melhorando/);
    expect(melhorar).toHaveBeenCalledTimes(1);
  });

  it("recusa campos vazios ou só com espaços", async () => {
    render(<Painel />);
    preencher("   \n\t ", "     ");
    await enviar();
    expect(screen.getByText("Conte o que você deseja alcançar.")).toBeDefined();
    expect(screen.getByText("Cole ou escreva o seu prompt.")).toBeDefined();
    expect(melhorar).not.toHaveBeenCalled();
  });

  it("recusa textos enormes e aceita o tamanho exato do limite", async () => {
    vi.mocked(melhorar).mockResolvedValue(RESPOSTA);
    render(<Painel />);
    preencher("a".repeat(100_000), "b".repeat(100_000));
    await enviar();
    expect(screen.getByText(`Use no máximo ${LIMITE_OBJETIVO} caracteres.`)).toBeDefined();
    expect(screen.getByText(`Use no máximo ${LIMITE_PROMPT} caracteres.`)).toBeDefined();
    expect(melhorar).not.toHaveBeenCalled();
    preencher("a".repeat(LIMITE_OBJETIVO), "b".repeat(LIMITE_PROMPT));
    await enviar();
    expect(melhorar).toHaveBeenCalledTimes(1);
  });

  it("salva a chave colada sem espaços nem quebras de linha", async () => {
    render(<Painel />);
    await clicar("Configuração da IA");
    escrever("Cole a chave aqui", "  \r\n abc123 \t\r\n ");
    await clicar("Salvar chave");
    expect(salvarChave).toHaveBeenCalledWith("gemini", "abc123");
  });

  it("apaga a chave digitada ao trocar de provedor", async () => {
    render(<Painel />);
    await clicar("Configuração da IA");
    escrever("Cole a chave aqui", "chave-do-google");
    await clicar("Outros provedores");
    fireEvent.change(screen.getByLabelText("Provedor"), { target: { value: "openai" } });
    expect(campo("Cole a chave aqui").value).toBe("");
    expect(botao("Salvar chave").disabled).toBe(true);
    expect(salvarChave).not.toHaveBeenCalled();
  });

  it("salvamento atrasado não vale para o provedor escolhido depois", async () => {
    tauri.ligado = true;
    vi.mocked(temChave).mockResolvedValue(false);
    let concluir = () => {};
    vi.mocked(salvarChave).mockReturnValue(new Promise<void>((ok) => (concluir = ok)));
    await act(async () => {
      render(<Painel />);
    });
    escrever("Cole a chave aqui", "chave-do-google");
    await clicar("Salvar chave");
    await clicar("Outros provedores");
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Provedor"), { target: { value: "openai" } });
    });
    await act(async () => concluir());
    // A OpenAI não tem chave: a configuração precisa continuar aberta.
    expect(screen.queryByRole("region", { name: "Configuração da IA" })).not.toBeNull();
  });

  it("depois de um erro, a nova tentativa funciona", async () => {
    vi.mocked(melhorar).mockRejectedValueOnce("Sem conexão.").mockResolvedValue(RESPOSTA);
    render(<Painel />);
    preencher();
    await enviar();
    expect(screen.getByRole("status").textContent).toContain("Sem conexão");
    await enviar();
    expect(screen.getByRole("status").textContent).toBe("Pronto.");
    expect(screen.getByLabelText("Prompt melhorado")).toBeDefined();
  });

  it("ESC esconde a janela e mantém o texto", async () => {
    tauri.ligado = true;
    await act(async () => {
      render(<Painel />);
    });
    preencher();
    fireEvent.keyDown(campo("Seu objetivo"), { key: "Escape" });
    expect(tauri.esconder).toHaveBeenCalledTimes(1);
    expect(campo("Seu objetivo").value).toBe("Vender mais");
  });

  it("abrir e fechar a engrenagem não perde o texto", async () => {
    render(<Painel />);
    preencher("meu objetivo", "meu pedido");
    for (let i = 0; i < 6; i++) await clicar("Configuração da IA");
    expect(campo("Seu objetivo").value).toBe("meu objetivo");
    expect(campo("Seu pedido para a IA").value).toBe("meu pedido");
  });

  it("aguenta 300 ações aleatórias (semente fixa) sem lançar exceção", async () => {
    let semente = 1234;
    const sortear = (n: number) => {
      semente = (semente * 48271) % 2147483647;
      return semente % n;
    };
    const textos = ["", "   ", "oi", "\n\t", "🦊 <script>", "x".repeat(9_000)];
    const falhas: unknown[] = [];
    const anotar = (evento: ErrorEvent) => falhas.push(evento.error);
    window.addEventListener("error", anotar);
    const consoleErro = vi.spyOn(console, "error").mockImplementation((...args) => falhas.push(args));
    let pedidos = 0;
    vi.mocked(melhorar).mockImplementation(() =>
      ++pedidos % 3 === 0 ? Promise.reject("falhou") : Promise.resolve(RESPOSTA),
    );
    Element.prototype.scrollIntoView = vi.fn();
    render(<Painel />);

    for (let passo = 0; passo < 300; passo++) {
      // querySelectorAll é bem mais rápido que getAllByRole e alcança também o que está escondido.
      const alvos = [...document.querySelectorAll<HTMLElement>("button, textarea, input, select")].filter(
        (alvo) => !alvo.closest("[hidden]"),
      );
      const alvo = alvos[sortear(alvos.length)];
      await act(async () => {
        if (sortear(20) === 0) fireEvent.keyDown(window, { key: "Escape" });
        else if (alvo instanceof HTMLSelectElement)
          fireEvent.change(alvo, { target: { value: alvo.options[sortear(alvo.options.length)].value } });
        else if (alvo.matches("textarea, input:not([type=checkbox])"))
          fireEvent.change(alvo, { target: { value: textos[sortear(textos.length)] } });
        else fireEvent.click(alvo);
      });
    }

    window.removeEventListener("error", anotar);
    consoleErro.mockRestore();
    expect(falhas).toEqual([]);
    await waitFor(() => expect(screen.getByRole("heading", { name: "Eazyp" })).toBeDefined());
  }, 30_000);
});

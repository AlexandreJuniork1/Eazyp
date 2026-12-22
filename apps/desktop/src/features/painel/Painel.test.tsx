import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Configuracao } from "./Configuracao";
import { abrirSite, avisarMascote, melhorar, PROVEDORES, salvarChave } from "./ia";
import { Painel } from "./Painel";
import { Resultado } from "./Resultado";

vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  melhorar: vi.fn(),
  avisarMascote: vi.fn(),
  salvarChave: vi.fn(),
  abrirSite: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const enviar = () => fireEvent.click(screen.getByRole("button", { name: "Melhorar meu pedido" }));
const escrever = (rotulo: RegExp, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

describe("Painel", () => {
  it("pede os dois campos antes de enviar", async () => {
    render(<Painel />);
    enviar();
    expect(await screen.findByText("Conte o que você deseja alcançar.")).toBeDefined();
    expect(screen.getByText("Cole ou escreva o seu prompt.")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  async function preencherEEnviar() {
    render(<Painel />);
    escrever(/Seu objetivo/, "Criar um site de vendas");
    escrever(/Seu pedido para a IA/, "Crie um site bonito");
    fireEvent.click(screen.getByLabelText("Mais técnico"));
    enviar();
  }

  it("mostra o resultado, avisa o mascote e refaz com o ajuste", async () => {
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva...", perguntas: ["Qual o público?"] });
    await preencherEEnviar();
    expect(await screen.findByLabelText("Prompt melhorado")).toBeDefined();
    expect(screen.getByText("Qual o público?")).toBeDefined();
    expect(vi.mocked(avisarMascote).mock.calls).toEqual([["processando"], ["concluido"]]);
    escrever(/Ajuste/, "mais curto");
    fireEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    await waitFor(() =>
      expect(vi.mocked(melhorar)).toHaveBeenLastCalledWith(
        expect.objectContaining({ anterior: "Desenvolva...", ajuste: "mais curto" }),
      ),
    );
  });

  it("preenche os dois campos com o exemplo", () => {
    render(<Painel />);
    fireEvent.click(screen.getByRole("button", { name: "Ver exemplo" }));
    expect((screen.getByLabelText("Seu objetivo") as HTMLTextAreaElement).value).toBe("Vender mais cortes na barbearia");
    expect((screen.getByLabelText("Seu pedido para a IA") as HTMLTextAreaElement).value).toBe("faz um post pro instagram");
    expect(screen.queryByRole("button", { name: "Ver exemplo" })).toBeNull();
  });

  it("desabilita o botão enquanto roda", async () => {
    vi.mocked(melhorar).mockReturnValue(new Promise(() => {}));
    await preencherEEnviar();
    const botao = await screen.findByRole("button", { name: /Melhorando/ });
    expect((botao as HTMLButtonElement).disabled).toBe(true);
  });

  it("avisa que chave nova pode demorar quando é recusada", async () => {
    vi.mocked(melhorar).mockRejectedValue("O Google recusou a chave.");
    await preencherEEnviar();
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("espere um minuto"));
  });

  it("mostra o erro sem inventar resultado", async () => {
    vi.mocked(melhorar).mockRejectedValue("Sem conexão com a Anthropic.");
    await preencherEEnviar();
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Sem conexão"));
    expect(screen.queryByLabelText("Prompt melhorado")).toBeNull();
    expect(vi.mocked(avisarMascote)).toHaveBeenLastCalledWith("erro");
  });
});

describe("Configuracao", () => {
  const montar = () =>
    render(
      <Configuracao
        temChave={false}
        provedor={PROVEDORES[0]}
        modelo={PROVEDORES[0].modelos[0].id}
        aoMudarProvedor={vi.fn()}
        aoMudarModelo={vi.fn()}
        aoMudarChave={vi.fn()}
      />,
    );

  it("salva a chave sem os espaços colados", async () => {
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    montar();
    escrever(/Cole a chave/, "  abc123  ");
    fireEvent.click(screen.getByRole("button", { name: "Salvar chave" }));
    await waitFor(() => expect(salvarChave).toHaveBeenCalledWith("gemini", "abc123"));
  });

  it("abre a página da chave e mostra o endereço se não conseguir", async () => {
    vi.mocked(abrirSite).mockRejectedValue("comando inexistente");
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Abrir página da chave" }));
    expect((await screen.findByRole("alert")).textContent).toContain("aistudio.google.com/apikey");
    expect(abrirSite).toHaveBeenCalledWith("gemini");
  });

  it("esconde os outros provedores até pedirem", () => {
    montar();
    expect(screen.queryByLabelText("Provedor")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Outros provedores" }));
    expect(screen.getByLabelText("Provedor")).toBeDefined();
  });
});

describe("Resultado", () => {
  it("copia o texto e confirma", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<Resultado texto="Prompt pronto" />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));
    expect(await screen.findByRole("button", { name: "Copiado" })).toBeDefined();
    expect(writeText).toHaveBeenCalledWith("Prompt pronto");
    vi.unstubAllGlobals();
  });
});

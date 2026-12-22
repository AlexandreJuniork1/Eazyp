import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { avisarMascote, melhorar } from "./ia";
import { Painel } from "./Painel";
import { Resultado } from "./Resultado";

vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  melhorar: vi.fn(),
  avisarMascote: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const enviar = () => fireEvent.click(screen.getByRole("button", { name: "Melhorar prompt" }));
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
    escrever(/O que você quer/, "Criar um site de vendas");
    escrever(/Seu rascunho/, "Crie um site bonito");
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

  it("mostra o erro sem inventar resultado", async () => {
    vi.mocked(melhorar).mockRejectedValue("Sem conexão com a Anthropic.");
    await preencherEEnviar();
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Sem conexão"));
    expect(screen.queryByLabelText("Prompt melhorado")).toBeNull();
    expect(vi.mocked(avisarMascote)).toHaveBeenLastCalledWith("erro");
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

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Painel } from "./Painel";
import { Resultado } from "./Resultado";

afterEach(cleanup);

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

  it("não finge resultado enquanto a IA não está conectada", async () => {
    render(<Painel />);
    escrever(/deseja alcançar/, "Criar um site de vendas");
    escrever(/Cole ou escreva/, "Crie um site bonito");
    fireEvent.click(screen.getByLabelText("Mais técnico"));
    enviar();
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("ainda não está conectada"),
    );
    expect(screen.queryByLabelText("Prompt melhorado")).toBeNull();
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

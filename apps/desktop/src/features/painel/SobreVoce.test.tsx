import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { melhorar, salvarChave } from "./ia";
import { Painel } from "./Painel";
import { SobreVoce } from "./SobreVoce";

vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  melhorar: vi.fn(),
  avisarMascote: vi.fn(),
  salvarChave: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  localStorage.clear();
});

const clicar = (nome: string) =>
  act(async () => void fireEvent.click(screen.getByRole("button", { name: nome })));
const campo = () => screen.getByLabelText(/Quem é você/) as HTMLTextAreaElement;
const escrever = (valor: string) => fireEvent.change(campo(), { target: { value: valor } });
const salvo = () => localStorage.getItem("sobre");

describe("SobreVoce", () => {
  it("abre com o foco no campo, salva e apaga", async () => {
    render(<SobreVoce />);
    await clicar("Sobre você");
    expect(document.activeElement).toBe(campo());
    expect(campo().maxLength).toBe(600);
    escrever("  Sou professora  ");
    await clicar("Salvar");
    expect(salvo()).toBe("Sou professora");
    expect(screen.getByText("Salvo.")).toBeDefined();
    await clicar("Apagar");
    expect(salvo()).toBeNull();
    expect(campo().value).toBe("");
    expect(document.activeElement).toBe(campo());
  });

  it("mostra o que já estava salvo", async () => {
    localStorage.setItem("sobre", "Sou professora");
    render(<SobreVoce />);
    await clicar("Sobre você");
    expect(campo().value).toBe("Sou professora");
  });

  it("com CPF, só salva se a pessoa confirmar", async () => {
    render(<SobreVoce />);
    await clicar("Sobre você");
    escrever("meu CPF é 123.456.789-09");
    await clicar("Salvar");
    expect(salvo()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Corrigir" }));
    await clicar("Corrigir");
    expect(document.activeElement).toBe(campo());
    await clicar("Salvar");
    await clicar("Salvar assim mesmo");
    expect(salvo()).toBe("meu CPF é 123.456.789-09");
    expect(document.activeElement).toBe(campo());
  });

  it("mudar o texto descarta o aviso", async () => {
    render(<SobreVoce />);
    await clicar("Sobre você");
    escrever("meu CPF é 123.456.789-09");
    await clicar("Salvar");
    escrever("ligue (11) 98765-4321");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(salvo()).toBeNull();
  });
});

describe("perfil no pedido", () => {
  const pedir = async () => {
    fireEvent.change(screen.getByLabelText("Seu pedido"), { target: { value: "um post" } });
    await clicar("Gerar");
    await waitFor(() => expect(melhorar).toHaveBeenCalled());
    await screen.findByLabelText("Prompt melhorado");
  };

  it("vai ao gerar, refazer e ajustar, e para de ir quando apagado", async () => {
    localStorage.setItem("sobre", "Sou professora");
    render(<Painel />);
    await pedir();
    await clicar("Refazer");
    fireEvent.change(screen.getByLabelText("Ajuste"), { target: { value: "mais curto" } });
    await clicar("Ajustar");
    await clicar("Configuração da IA");
    await clicar("Sobre você");
    await clicar("Apagar");
    await clicar("Voltar ao pedido");
    await clicar("Refazer");
    expect(vi.mocked(melhorar).mock.calls.map(([pedido]) => pedido.sobre)).toEqual([
      "Sou professora",
      "Sou professora",
      "Sou professora",
      undefined,
    ]);
  });

  it("o teste da chave não leva o perfil", async () => {
    localStorage.setItem("sobre", "Sou professora");
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    render(<Painel />);
    await clicar("Configuração da IA");
    fireEvent.change(screen.getByLabelText(/Cole a chave/), { target: { value: "abc123" } });
    await clicar("Salvar chave");
    expect(melhorar).toHaveBeenCalledOnce();
    expect(vi.mocked(melhorar).mock.calls[0][0]).not.toHaveProperty("sobre");
  });
});

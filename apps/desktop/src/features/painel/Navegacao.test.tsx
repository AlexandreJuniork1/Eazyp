import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { escolherTecla, melhorar, teclasDaFlechada, temChave } from "./ia";
import { Painel } from "./Painel";

const ouvintes = vi.hoisted(() => new Map<string, (evento: { payload: unknown }) => void>());
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => null), isTauri: () => true }));
vi.mock("@tauri-apps/api/event", () => ({
  emit: vi.fn(async () => {}),
  listen: vi.fn(async (nome: string, ouvir: (evento: { payload: unknown }) => void) => {
    ouvintes.set(nome, ouvir);
    return () => {};
  }),
}));
vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  escolherTecla: vi.fn(),
  melhorar: vi.fn(),
  teclasDaFlechada: vi.fn(),
  temChave: vi.fn(),
}));

const montar = () => act(async () => void render(<Painel />));
const clicar = (nome: string) => act(async () => screen.getByRole("button", { name: nome }).click());
const aba = (nome: string) => screen.getByRole("tab", { name: nome });

describe("navegação do painel", () => {
  beforeEach(() => {
    vi.mocked(temChave).mockResolvedValue(true);
    vi.mocked(teclasDaFlechada).mockResolvedValue({ atual: "a", opcoes: [["a", "Alt+Q"], ["b", "F8"]] });
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("com chave, a engrenagem abre nas roupinhas e as setas trocam de aba", async () => {
    await montar();
    await clicar("Configurações");
    expect(aba("Roupinhas").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(aba("Roupinhas"));
    fireEvent.keyDown(aba("Roupinhas"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(aba("IA"));
    expect(screen.getByRole("heading", { name: "Tudo certo, a IA está ligada" })).toBeDefined();
    expect(screen.queryByLabelText("Cole a chave aqui")).toBeNull();
    await clicar("Trocar chave");
    expect(document.activeElement).toBe(screen.getByLabelText("Cole a chave aqui"));
  });

  it("sem chave, já abre na aba da IA", async () => {
    vi.mocked(temChave).mockResolvedValue(false);
    await montar();
    expect(aba("IA").getAttribute("aria-selected")).toBe("true");
  });

  it("uma flechada não apaga o que foi digitado e não salvo", async () => {
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Pronto" });
    await montar();
    await clicar("Configurações");
    act(() => aba("Sobre você").click());
    fireEvent.change(screen.getByLabelText(/Quem é você/), { target: { value: "Sou professora" } });
    await act(async () => ouvintes.get("flechada:pedido")!({ payload: { texto: "um post", janela: 1, x: 0, y: 0 } }));
    expect(screen.queryByRole("tablist")).toBeNull();
    await clicar("Configurações");
    act(() => aba("Sobre você").click());
    expect((screen.getByLabelText(/Quem é você/) as HTMLTextAreaElement).value).toBe("Sou professora");
  });

  it("troca a tecla da Flechada, e a ocupada não vale", async () => {
    await montar();
    await clicar("Atalhos");
    const tecla = screen.getByLabelText("Trocar tecla") as HTMLSelectElement;
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Atalhos" }));
    vi.mocked(escolherTecla).mockRejectedValueOnce("Outro programa já usa essa tecla.");
    await act(async () => fireEvent.change(tecla, { target: { value: "b" } }));
    expect(screen.getByRole("alert").textContent).toContain("Outro programa");
    expect(tecla.value).toBe("a");
    await act(async () => fireEvent.change(tecla, { target: { value: "b" } }));
    expect(escolherTecla).toHaveBeenLastCalledWith("b");
    expect(tecla.value).toBe("b");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

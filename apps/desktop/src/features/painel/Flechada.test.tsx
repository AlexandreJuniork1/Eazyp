import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { avisarMascote, cancelar, colarFlechada, melhorar, mostrarPainel, reagirMascote, temChave } from "./ia";
import { Painel } from "./Painel";

// Arquivo à parte: aqui o Tauri é simulado, e o Painel.test.tsx roda sem ele.
const ouvintes = vi.hoisted(() => new Map<string, (evento: { payload: unknown }) => void>());

vi.mock("@tauri-apps/api/core", () => ({ isTauri: () => true, invoke: () => Promise.resolve() }));
vi.mock("@tauri-apps/api/event", () => ({
  emit: () => Promise.resolve(),
  listen: (nome: string, ouvinte: (evento: { payload: unknown }) => void) => {
    ouvintes.set(nome, ouvinte);
    return Promise.resolve(() => {});
  },
}));
vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  melhorar: vi.fn(),
  avisarMascote: vi.fn(),
  cancelar: vi.fn(),
  temChave: vi.fn(),
  colarFlechada: vi.fn(),
  reagirMascote: vi.fn(),
  mostrarPainel: vi.fn(),
}));

const alvo = { texto: "quero um app\n", janela: 42, x: 10, y: 20, acao: "prompt" };
const emitir = (nome: string, payload?: unknown) =>
  act(async () => ouvintes.get(nome)!({ payload }));
const montar = () => act(async () => void render(<Painel />));

describe("Flechada", () => {
  beforeEach(() => {
    vi.mocked(temChave).mockResolvedValue(true);
    vi.mocked(colarFlechada).mockResolvedValue(undefined);
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
  });
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    localStorage.clear();
  });

  it("gera, manda colar no alvo e guarda o resultado para copiar", async () => {
    await montar();
    await emitir("flechada:pedido", alvo);
    expect(melhorar).toHaveBeenCalledWith(expect.objectContaining({ prompt: "quero um app" }));
    expect(colarFlechada).toHaveBeenCalledWith(alvo, "Desenvolva...");
    expect(screen.getByLabelText("Prompt melhorado").textContent).toContain("Desenvolva...");
    // Quem anuncia o fim é o Rust, que sabe se colou.
    expect(avisarMascote).not.toHaveBeenCalledWith("concluido");
    expect(mostrarPainel).not.toHaveBeenCalled();
  });

  it("conta para a evolução e já atira a flecha recém-ganha", async () => {
    localStorage.setItem("evolucao", '{"prompts":9}');
    let naHoraDoTiro: unknown;
    vi.mocked(colarFlechada).mockImplementation(async () => {
      naHoraDoTiro = JSON.parse(localStorage.getItem("evolucao")!);
    });
    await montar();
    await emitir("flechada:pedido", alvo);
    expect(naHoraDoTiro).toEqual({ prompts: 10, acessorio: null, flecha: "fogo", reacao: null });
    expect(reagirMascote).toHaveBeenCalledWith("conquista");
  });

  it("leva o perfil salvo", async () => {
    localStorage.setItem("sobre", "Sou professora");
    await montar();
    await emitir("flechada:pedido", alvo);
    expect(melhorar).toHaveBeenCalledWith(expect.objectContaining({ sobre: "Sou professora" }));
  });

  it("dado pessoal abre o painel e não envia nem cola sozinho", async () => {
    await montar();
    await emitir("flechada:pedido", { ...alvo, texto: "meu CPF é 123.456.789-09" });
    expect(melhorar).not.toHaveBeenCalled();
    expect(mostrarPainel).toHaveBeenCalledOnce();
    await act(async () => screen.getByRole("button", { name: "Enviar assim mesmo" }).click());
    expect(melhorar).toHaveBeenCalledOnce();
    expect(colarFlechada).not.toHaveBeenCalled();
  });

  it("sem chave, abre a configuração em vez de enviar", async () => {
    vi.mocked(temChave).mockResolvedValue(false);
    await montar();
    await emitir("flechada:pedido", alvo);
    expect(melhorar).not.toHaveBeenCalled();
    expect(mostrarPainel).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Configuração da IA", { selector: "section" })).toBeDefined();
  });

  it("corrigir não leva perfil nem estilo, e guarda as pontas do texto", async () => {
    localStorage.setItem("sobre", "Sou professora");
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Você vem?" });
    await montar();
    const corrigir = { ...alvo, texto: "  vc vem\n", acao: "corrigir" };
    await emitir("flechada:pedido", corrigir);
    expect(vi.mocked(melhorar).mock.lastCall![0]).toMatchObject({ prompt: "vc vem", acao: "corrigir", opcoes: [], sobre: undefined });
    expect(colarFlechada).toHaveBeenCalledWith(corrigir, "  Você vem?\n");
    expect(screen.getByLabelText("Texto pronto")).toBeDefined();
    await act(async () => screen.getByRole("button", { name: "Refazer", hidden: true }).click());
    expect(vi.mocked(melhorar).mock.lastCall![0]).toMatchObject({ acao: "corrigir", anterior: "Você vem?" });
  });

  it("um erro da IA não cola nada", async () => {
    vi.mocked(melhorar).mockRejectedValue("Limite gratuito atingido.");
    await montar();
    await emitir("flechada:pedido", alvo);
    expect(colarFlechada).not.toHaveBeenCalled();
    expect(avisarMascote).toHaveBeenLastCalledWith("erro");
  });

  it("durante a geração não paga outra, e a tecla desiste", async () => {
    vi.mocked(melhorar).mockReturnValue(new Promise(() => {}));
    const agora = vi.spyOn(Date, "now").mockReturnValue(1_000);
    await montar();
    await emitir("flechada:pedido", alvo);
    await emitir("flechada:pedido", alvo);
    expect(melhorar).toHaveBeenCalledOnce();
    agora.mockReturnValue(2_000);
    await emitir("flechada:cancelar");
    expect(cancelar).toHaveBeenCalledOnce();
    agora.mockRestore();
  });
});

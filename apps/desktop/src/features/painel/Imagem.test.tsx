import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IMAGEM_PRONTA, PEDIDO_DA_IMAGEM } from "./Imagem";
import { melhorar, recortar, temChave } from "./ia";
import { Painel } from "./Painel";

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
  recortar: vi.fn(),
  temChave: vi.fn(),
}));

const clicar = (nome: string) =>
  act(async () => void fireEvent.click(screen.getByRole("button", { name: nome })));
const campo = () => screen.getByLabelText("Seu pedido") as HTMLTextAreaElement;
const escrever = (value: string) => fireEvent.change(campo(), { target: { value } });
const miniatura = () => screen.queryByAltText("Pedaço da tela que você marcou") as HTMLImageElement | null;
const enviado = () => vi.mocked(melhorar).mock.lastCall![0];

async function marcar(imagem: string | null = "AAAA") {
  vi.mocked(recortar).mockResolvedValue(imagem);
  await clicar("Marcar um pedaço da tela");
}

describe("Olho da raposa no painel", () => {
  beforeEach(async () => {
    vi.mocked(temChave).mockResolvedValue(true);
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
    await act(async () => void render(<Painel />));
  });
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
    localStorage.clear();
  });

  it("mostra a miniatura com o aviso e só envia quando a pessoa manda", async () => {
    await marcar();
    expect(miniatura()!.src).toBe("data:image/png;base64,AAAA");
    expect(screen.getByText(/^Esta imagem vai para o provedor de IA. Confira se não tem senha/)).toBeDefined();
    // O leitor de tela ouve o mesmo aviso.
    expect(screen.getByRole("status").textContent).toBe(IMAGEM_PRONTA);
    expect(screen.getByRole("status").className).toBe("sr-only");
    expect(melhorar).not.toHaveBeenCalled();
    escrever("explique o erro");
    await clicar("Gerar");
    expect(enviado()).toMatchObject({ prompt: "explique o erro", imagem: "AAAA" });
  });

  it("sem texto, usa o pedido padrão", async () => {
    await marcar();
    await clicar("Gerar");
    expect(enviado()).toMatchObject({ prompt: PEDIDO_DA_IMAGEM, imagem: "AAAA" });
  });

  it("refazer leva a imagem do resultado, não a marcada depois", async () => {
    await marcar();
    await clicar("Gerar");
    await marcar("BBBB");
    await clicar("Refazer");
    expect(enviado()).toMatchObject({ anterior: "Desenvolva...", imagem: "AAAA" });
    // Fechar o resultado descarta a dele e mantém a que ainda não foi enviada.
    await clicar("Fechar resultado");
    expect(miniatura()!.src).toContain("BBBB");
  });

  it("fechar o resultado descarta a imagem", async () => {
    await marcar();
    await clicar("Gerar");
    await clicar("Fechar resultado");
    expect(miniatura()).toBeNull();
    escrever("outro pedido");
    await clicar("Gerar");
    expect(enviado().imagem).toBeUndefined();
  });

  it("tirar a imagem vale também para refazer", async () => {
    await marcar();
    await clicar("Gerar");
    await clicar("Tirar a imagem");
    expect(miniatura()).toBeNull();
    expect(campo().value).toBe("");
    await clicar("Refazer");
    expect(enviado().imagem).toBeUndefined();
  });

  it("marcar com o aviso de CPF aberto o descarta e devolve o foco ao pedido", async () => {
    escrever("meu CPF é 123.456.789-09");
    await clicar("Gerar");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Corrigir" }));
    await marcar();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(campo()));
    expect(melhorar).not.toHaveBeenCalled();
  });

  it("desistir do recorte mantém o que já estava", async () => {
    await marcar();
    await marcar(null);
    expect(miniatura()).not.toBeNull();
  });

  it("avisa a falha do recorte sem oferecer um reenvio", async () => {
    vi.mocked(recortar).mockRejectedValue("Não consegui capturar a tela.");
    await clicar("Marcar um pedaço da tela");
    expect(screen.getByText("Não consegui capturar a tela.")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("tentar de novo depois de um erro leva a mesma imagem", async () => {
    vi.mocked(melhorar).mockRejectedValueOnce("Sem conexão.");
    await marcar();
    await clicar("Gerar");
    await clicar("Tentar de novo");
    expect(melhorar).toHaveBeenCalledTimes(2);
    expect(enviado().imagem).toBe("AAAA");
  });

  it("a Flechada nunca leva a imagem, nem ao refazer", async () => {
    await marcar();
    await act(async () =>
      ouvintes.get("flechada:pedido")!({ payload: { texto: "quero um app", janela: 1, x: 0, y: 0 } }),
    );
    expect(enviado().imagem).toBeUndefined();
    await clicar("Refazer");
    expect(enviado().imagem).toBeUndefined();
  });
});

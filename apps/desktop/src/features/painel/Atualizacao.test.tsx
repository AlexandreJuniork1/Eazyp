import { invoke } from "@tauri-apps/api/core";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Atualizacao } from "./Atualizacao";

const ouvintes = vi.hoisted(() => new Map<string, (evento: { payload: unknown }) => void>());

vi.mock("@tauri-apps/api/core", () => ({ isTauri: () => true, invoke: vi.fn() }));
vi.mock("@tauri-apps/api/event", () => ({
  listen: (nome: string, ouvinte: (evento: { payload: unknown }) => void) => {
    ouvintes.set(nome, ouvinte);
    return Promise.resolve(() => {});
  },
}));

const nova = { versao: "0.5.0", aviso: null };
const nenhuma = { versao: null, aviso: null };
const avisar = (payload: unknown) =>
  act(async () => ouvintes.get("atualizacao:estado")!({ payload }));
/** Monta com o estado guardado no Rust e a resposta de "Atualizar agora". */
async function montar(guardado: unknown, instalar = () => Promise.resolve<unknown>(undefined)) {
  vi.mocked(invoke).mockImplementation((comando) =>
    comando === "atualizar_agora" ? instalar() : Promise.resolve(guardado),
  );
  await act(async () => void render(<Atualizacao />));
}
const clicar = (nome: string) =>
  act(async () => void fireEvent.click(screen.getByRole("button", { name: nome })));

describe("Atualizacao", () => {
  beforeEach(() => ouvintes.clear());
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("não aparece sem versão nova e aparece quando o aviso chega", async () => {
    await montar(nenhuma);
    expect(screen.queryByRole("region")).toBeNull();
    await avisar(nova);
    expect(screen.getByText("Nova versão 0.5.0")).toBeDefined();
  });

  it("mostra a versão achada antes de o painel abrir; Depois esconde até o próximo aviso", async () => {
    await montar(nova);
    expect(screen.getByText("Nova versão 0.5.0")).toBeDefined();
    await clicar("Depois");
    expect(screen.queryByRole("region")).toBeNull();
    expect(invoke).not.toHaveBeenCalledWith("atualizar_agora");
    await avisar(nova);
    expect(screen.getByText("Nova versão 0.5.0")).toBeDefined();
  });

  it("atualiza sem mandar endereço nem versão e trava o botão durante o download", async () => {
    await montar(nova, () => new Promise(() => {}));
    await clicar("Atualizar agora");
    expect(vi.mocked(invoke).mock.lastCall).toEqual(["atualizar_agora"]);
    expect(screen.getByRole("status").textContent).toContain("Baixando");
    expect(screen.getByRole<HTMLButtonElement>("button").disabled).toBe(true);
  });

  it("mostra o erro e deixa tentar de novo", async () => {
    await montar(nova, () => Promise.reject("Confira a internet."));
    await clicar("Atualizar agora");
    expect(screen.getByRole("alert").textContent).toBe("Confira a internet.");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Atualizar agora" }).disabled).toBe(false);
  });

  it("sem novidade, mostra só a resposta da busca", async () => {
    await montar(nenhuma);
    await avisar({ versao: null, aviso: "Você já está na versão mais nova." });
    expect(screen.getByRole("status").textContent).toBe("Você já está na versão mais nova.");
    expect(screen.queryByRole("button", { name: "Atualizar agora" })).toBeNull();
    await clicar("Fechar");
    expect(screen.queryByRole("region")).toBeNull();
  });
});

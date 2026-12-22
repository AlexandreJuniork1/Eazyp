import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ehEstado, ESTADOS } from "./estados";
import { Mascote } from "./Mascote";
import { TEMPO_PARA_DORMIR_MS } from "./useEstadoMascote";

describe("estados do mascote", () => {
  it("tem os oito estados, cada um com imagem própria", () => {
    const imagens = Object.values(ESTADOS).map((e) => e.imagem);
    expect(imagens).toHaveLength(8);
    expect(new Set(imagens).size).toBe(8);
  });

  it("recusa nomes desconhecidos", () => {
    expect(ehEstado("erro")).toBe(true);
    expect(ehEstado("toString")).toBe(false);
    expect(ehEstado(3)).toBe(false);
  });
});

describe("Mascote", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("dorme após o tempo parado e acorda com o mouse", () => {
    render(<Mascote />);
    const imagem = () => screen.getByRole("img").getAttribute("alt");
    expect(imagem()).toContain("aguardando você");

    act(() => vi.advanceTimersByTime(TEMPO_PARA_DORMIR_MS));
    expect(imagem()).toContain("em espera");

    fireEvent.pointerEnter(screen.getByRole("img").parentElement!);
    expect(imagem()).toContain("aguardando você");
  });

  it("não dorme enquanto houver atividade", () => {
    render(<Mascote />);
    const area = screen.getByRole("img").parentElement!;

    act(() => vi.advanceTimersByTime(TEMPO_PARA_DORMIR_MS - 1000));
    fireEvent.pointerEnter(area);
    act(() => vi.advanceTimersByTime(TEMPO_PARA_DORMIR_MS - 1000));

    expect(screen.getByRole("img").getAttribute("alt")).toContain("aguardando você");
  });
});

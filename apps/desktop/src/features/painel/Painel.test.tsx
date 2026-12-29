import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Configuracao } from "./Configuracao";
import { abrirSite, avisarMascote, cancelar, melhorar, PROVEDORES, salvarChave } from "./ia";
import { Painel } from "./Painel";
import { Resultado } from "./Resultado";

vi.mock("./ia", async (original) => ({
  ...(await original<typeof import("./ia")>()),
  melhorar: vi.fn(),
  avisarMascote: vi.fn(),
  salvarChave: vi.fn(),
  abrirSite: vi.fn(),
  cancelar: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear(); // os prompts contados num teste dariam prêmio em outro
});

const enviar = () => fireEvent.click(screen.getByRole("button", { name: "Gerar" }));
const escrever = (rotulo: RegExp, valor: string) =>
  fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

describe("Painel", () => {
  it("pede o texto antes de enviar", async () => {
    render(<Painel />);
    enviar();
    expect(await screen.findByText("Escreva o seu pedido.")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  async function preencherEEnviar() {
    render(<Painel />);
    escrever(/Seu pedido/, "Crie um site bonito");
    fireEvent.click(screen.getByLabelText("Mais técnico"));
    enviar();
  }

  it("mostra o resultado, avisa o mascote e refaz com o ajuste", async () => {
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
    await preencherEEnviar();
    expect(await screen.findByLabelText("Prompt melhorado")).toBeDefined();
    expect(vi.mocked(avisarMascote).mock.calls).toEqual([["processando"], ["concluido"]]);
    escrever(/Ajuste/, "mais curto");
    fireEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    await waitFor(() =>
      expect(vi.mocked(melhorar)).toHaveBeenLastCalledWith(
        expect.objectContaining({ anterior: "Desenvolva...", ajuste: "mais curto" }),
      ),
    );
  });

  const prompts = () => JSON.parse(localStorage.getItem("evolucao") ?? "{}").prompts;

  it("conta o prompt gerado e mostra o prêmio no painel", async () => {
    localStorage.setItem("evolucao", '{"prompts":3}');
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
    await preencherEEnviar();
    await screen.findByLabelText("Prompt melhorado");
    expect(screen.getByRole("status").textContent).toBe("Pronto.");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Refazer" })));
    expect(prompts()).toBe(5);
    expect(screen.getByRole("status").textContent).toBe("Pronto. A raposa ganhou: Cachecol.");
    // Salvar a chave depois disso ainda precisa ser anunciado.
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    fireEvent.click(screen.getByRole("button", { name: "Configuração da IA" }));
    escrever(/Cole a chave/, "abc123");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar chave" })));
    expect(screen.getByRole("status").textContent).toBe("Chave salva.");
  });

  it.each(["Sem conexão.", "cancelado"])("não conta quando termina em: %s", async (motivo) => {
    vi.mocked(melhorar).mockRejectedValue(motivo);
    await preencherEEnviar();
    await waitFor(() => expect(vi.mocked(avisarMascote).mock.calls).toHaveLength(2));
    expect(prompts()).toBeUndefined();
  });

  it("não conta o teste da chave", async () => {
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "ok" });
    render(<Painel />);
    fireEvent.click(screen.getByRole("button", { name: "Configuração da IA" }));
    escrever(/Cole a chave/, "abc123");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Salvar chave" })));
    expect(melhorar).toHaveBeenCalledOnce();
    expect(prompts()).toBeUndefined();
  });

  it("cancela a geração sem mostrar erro nem reenviar", async () => {
    let falhar: (motivo: string) => void = () => {};
    vi.mocked(melhorar).mockReturnValue(new Promise((_, rejeitar) => (falhar = rejeitar)));
    const agora = vi.spyOn(Date, "now").mockReturnValue(1000);
    render(<Painel />);
    escrever(/Seu pedido/, "Crie um site");
    await act(async () => enviar());
    agora.mockReturnValue(2000);
    fireEvent.click(screen.getByRole("button", { name: /Cancelar/ }));
    expect(cancelar).toHaveBeenCalledOnce();
    await act(async () => falhar("cancelado"));
    expect(screen.getByRole("status").textContent).toBe("");
    expect(screen.getByRole("button", { name: "Gerar" })).toBeDefined();
    expect(melhorar).toHaveBeenCalledOnce();
    expect(vi.mocked(avisarMascote).mock.lastCall).toEqual(["neutro"]);
    agora.mockRestore();
  });

  it("avisa antes de enviar um CPF e só envia se a pessoa confirmar", async () => {
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
    render(<Painel />);
    escrever(/Seu pedido/, "meu CPF é 123.456.789-09");
    await act(async () => enviar());
    expect(melhorar).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Enviar assim mesmo" }));
    });
    expect(melhorar).toHaveBeenCalledOnce();
  });

  async function avisoDeCpf() {
    render(<Painel />);
    escrever(/Seu pedido/, "meu CPF é 123.456.789-09");
    await act(async () => enviar());
  }

  it("leva o foco a Corrigir e devolve ao pedido", async () => {
    await avisoDeCpf();
    expect(screen.getByRole("alertdialog")).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Corrigir" }));
    fireEvent.click(screen.getByRole("button", { name: "Corrigir" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Seu pedido")));
  });

  it("voltar da configuração sem trocar nada mantém o foco no aviso", async () => {
    await avisoDeCpf();
    fireEvent.click(screen.getByRole("button", { name: "Configuração da IA" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao pedido" }));
    await act(() => new Promise((ok) => setTimeout(ok, 10)));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Corrigir" }));
  });

  it("trocar o provedor descarta o aviso sem enviar nada", async () => {
    await avisoDeCpf();
    fireEvent.click(screen.getByRole("button", { name: "Configuração da IA" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: /Comece em 3 passos/ }));
    fireEvent.click(screen.getByRole("button", { name: "Outros provedores" }));
    fireEvent.change(screen.getByLabelText("Provedor"), { target: { value: "openai" } });
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao pedido" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(melhorar).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Seu pedido")));
    localStorage.clear();
  });

  it("não apaga o ajuste digitado durante a geração", async () => {
    let concluir: (r: { prompt_melhorado: string }) => void = () => {};
    vi.mocked(melhorar)
      .mockResolvedValueOnce({ prompt_melhorado: "primeira" })
      .mockReturnValue(new Promise((ok) => (concluir = ok)));
    await preencherEEnviar();
    const refazer = await screen.findByRole("button", { name: "Refazer" });
    refazer.focus();
    fireEvent.click(refazer);
    expect(screen.getByRole("button", { name: "Gerando" })).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Seu pedido")));
    escrever(/Ajuste/, "em tópicos");
    await act(async () => concluir({ prompt_melhorado: "segunda" }));
    expect((screen.getByLabelText("Ajuste") as HTMLInputElement).value).toBe("em tópicos");
  });

  it("chave salva com teste que falha já aparece como salva", async () => {
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    vi.mocked(melhorar).mockRejectedValue("Sem conexão.");
    render(<Painel />);
    fireEvent.click(screen.getByRole("button", { name: "Configuração da IA" }));
    escrever(/Cole a chave/, "abc123");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Salvar chave" }));
    });
    expect(screen.getByRole("button", { name: "Remover chave" })).toBeDefined();
    expect(screen.getByRole("alert").textContent).toContain("A chave foi salva");
  });

  it("volta à versão anterior sem chamar a IA de novo", async () => {
    vi.mocked(melhorar)
      .mockResolvedValueOnce({ prompt_melhorado: "primeira" })
      .mockResolvedValueOnce({ prompt_melhorado: "segunda" });
    await preencherEEnviar();
    fireEvent.click(await screen.findByRole("button", { name: "Refazer" }));
    fireEvent.click(await screen.findByRole("button", { name: "Voltar à versão anterior" }));
    expect(screen.getByText("primeira")).toBeDefined();
    expect(melhorar).toHaveBeenCalledTimes(2);
  });

  it("manda os ajustes extras e oferece tentar de novo no erro", async () => {
    vi.mocked(melhorar).mockRejectedValueOnce("Sem conexão.").mockResolvedValue({ prompt_melhorado: "ok" });
    render(<Painel />);
    escrever(/Seu pedido/, "um post");
    fireEvent.click(screen.getByRole("button", { name: "Mais ajustes" }));
    fireEvent.click(screen.getByLabelText("Mais curto"));
    await act(async () => enviar());
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    });
    expect(melhorar).toHaveBeenLastCalledWith(expect.objectContaining({ opcoes: ["Mais curto"] }));
    expect(screen.getByLabelText("Prompt melhorado")).toBeDefined();
  });

  it("Enter repetido durante a geração faz uma só chamada paga", async () => {
    vi.mocked(melhorar).mockReturnValue(new Promise(() => {}));
    render(<Painel />);
    escrever(/Seu pedido/, "Crie um site");
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        fireEvent.keyDown(screen.getByLabelText("Seu pedido"), { key: "Enter" });
      });
    }
    expect(melhorar).toHaveBeenCalledTimes(1);
  });

  it("pedido novo que falha devolve o resultado anterior, e Refazer usa o pedido dele", async () => {
    vi.mocked(melhorar)
      .mockResolvedValueOnce({ prompt_melhorado: "Desenvolva..." })
      .mockRejectedValue("Sem conexão.");
    await preencherEEnviar();
    await screen.findByLabelText("Prompt melhorado");
    escrever(/Seu pedido/, "outro assunto");
    enviar();
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Sem conexão"));
    expect(screen.getByLabelText("Prompt melhorado").textContent).toContain("Desenvolva...");
    fireEvent.click(screen.getByRole("button", { name: "Refazer" }));
    await waitFor(() => expect(melhorar).toHaveBeenCalledTimes(3));
    expect(vi.mocked(melhorar)).toHaveBeenLastCalledWith(
      expect.objectContaining({ prompt: "Crie um site bonito", anterior: "Desenvolva..." }),
    );
  });

  it("o X fecha o resultado e limpa o campo", async () => {
    vi.mocked(melhorar).mockResolvedValue({ prompt_melhorado: "Desenvolva..." });
    await preencherEEnviar();
    const fechar = await screen.findByRole("button", { name: "Fechar resultado" });
    fechar.focus(); // pelo teclado o foco está no botão, que some no clique
    fireEvent.click(fechar);
    expect(screen.queryByLabelText("Prompt melhorado")).toBeNull();
    expect((screen.getByLabelText("Seu pedido") as HTMLTextAreaElement).value).toBe("");
    expect(document.activeElement).toBe(screen.getByLabelText("Seu pedido"));
  });

  it("troca a seta pelo X enquanto roda", async () => {
    vi.mocked(melhorar).mockReturnValue(new Promise(() => {}));
    await preencherEEnviar();
    expect(await screen.findByRole("button", { name: /Cancelar/ })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Gerar" })).toBeNull();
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
        aoSalvarChave={vi.fn()}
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

  it("não deixa remover a chave enquanto o teste dela roda", async () => {
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    vi.mocked(melhorar).mockReturnValue(new Promise(() => {}));
    render(<Painel />);
    fireEvent.click(screen.getByRole("button", { name: "Configuração da IA" }));
    escrever(/Cole a chave/, "abc123");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Salvar chave" }));
    });
    const remover = screen.getByRole("button", { name: "Remover chave" });
    expect((remover as HTMLButtonElement).disabled).toBe(true);
  });

  it("ignora o teste que termina depois de a configuração fechar", async () => {
    let concluir: (r: { prompt_melhorado: string }) => void = () => {};
    vi.mocked(salvarChave).mockResolvedValue(undefined);
    vi.mocked(melhorar).mockReturnValue(new Promise((ok) => (concluir = ok)));
    const aoMudarChave = vi.fn();
    const tela = render(
      <Configuracao
        temChave={false}
        provedor={PROVEDORES[0]}
        modelo={PROVEDORES[0].modelos[0].id}
        aoMudarProvedor={vi.fn()}
        aoMudarModelo={vi.fn()}
        aoSalvarChave={vi.fn()}
        aoMudarChave={aoMudarChave}
      />,
    );
    escrever(/Cole a chave/, "abc123");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Salvar chave" }));
    });
    tela.unmount();
    await act(async () => concluir({ prompt_melhorado: "ok" }));
    expect(aoMudarChave).not.toHaveBeenCalled();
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

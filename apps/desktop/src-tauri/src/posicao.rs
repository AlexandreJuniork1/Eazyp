//! Cálculo dos cantos da tela, em pixels físicos.

/// Canto da área útil do monitor onde o mascote pode ficar.
#[derive(Clone, Copy, Debug)]
pub enum Canto {
    SuperiorEsquerdo,
    SuperiorDireito,
    InferiorEsquerdo,
    InferiorDireito,
}

/// Devolve a posição da janela no canto pedido.
/// A origem pode ser negativa em monitores à esquerda ou acima do principal.
pub fn no_canto(
    canto: Canto,
    origem: (i32, i32),
    area: (u32, u32),
    janela: (u32, u32),
    margem: i32,
) -> (i32, i32) {
    let esquerda = origem.0 + margem;
    let topo = origem.1 + margem;
    let direita = origem.0 + area.0 as i32 - janela.0 as i32 - margem;
    let base = origem.1 + area.1 as i32 - janela.1 as i32 - margem;

    match canto {
        Canto::SuperiorEsquerdo => (esquerda, topo),
        Canto::SuperiorDireito => (direita, topo),
        Canto::InferiorEsquerdo => (esquerda, base),
        Canto::InferiorDireito => (direita, base),
    }
}

/// Posiciona uma janela à esquerda do mascote (ou à direita, se não couber),
/// alinhada pela base e sempre dentro da área útil.
pub fn ao_lado(
    mascote: (i32, i32),
    tamanho_mascote: (u32, u32),
    janela: (u32, u32),
    origem: (i32, i32),
    area: (u32, u32),
    margem: i32,
) -> (i32, i32) {
    let (largura, altura) = (janela.0 as i32, janela.1 as i32);
    let mut x = mascote.0 - largura - margem;
    if x < origem.0 {
        x = mascote.0 + tamanho_mascote.0 as i32 + margem;
    }
    let y = mascote.1 + tamanho_mascote.1 as i32 - altura;
    dentro((x, y), janela, origem, area)
}

/// Traz a posição para dentro da área útil; janela maior que a área fica no início dela.
pub fn dentro(
    posicao: (i32, i32),
    janela: (u32, u32),
    origem: (i32, i32),
    area: (u32, u32),
) -> (i32, i32) {
    let maximo_x = (origem.0 + area.0 as i32 - janela.0 as i32).max(origem.0);
    let maximo_y = (origem.1 + area.1 as i32 - janela.1 as i32).max(origem.1);
    (
        posicao.0.clamp(origem.0, maximo_x),
        posicao.1.clamp(origem.1, maximo_y),
    )
}

/// Lugar do balão: centrado sobre a raposa (abaixo dela se não couber em cima), dentro da área
/// útil. Devolve também se ficou acima e onde, a partir da esquerda do balão, está a raposa.
pub fn do_balao(
    mascote: (i32, i32),
    tamanho_mascote: (u32, u32),
    balao: (u32, u32),
    origem: (i32, i32),
    area: (u32, u32),
) -> ((i32, i32), bool, i32) {
    let centro = mascote.0 + tamanho_mascote.0 as i32 / 2;
    let acima = mascote.1 - balao.1 as i32 >= origem.1;
    let y = if acima {
        mascote.1 - balao.1 as i32
    } else {
        mascote.1 + tamanho_mascote.1 as i32
    };
    let posicao = dentro((centro - balao.0 as i32 / 2, y), balao, origem, area);
    (
        posicao,
        acima,
        (centro - posicao.0).clamp(0, balao.0 as i32),
    )
}

/// Verdadeiro se os dois retângulos (posição e tamanho) se sobrepõem.
pub fn cruza(a: ((i32, i32), (u32, u32)), b: ((i32, i32), (u32, u32))) -> bool {
    let ((ax, ay), (al, aa)) = a;
    let ((bx, by), (bl, ba)) = b;
    ax < bx + bl as i32 && bx < ax + al as i32 && ay < by + ba as i32 && by < ay + aa as i32
}

/// Posição que a pessoa quer para o painel, antes de o limite da tela mexer nela.
/// `ultima` é o par (desejada, aplicada) da mudança de altura anterior: se a janela ainda
/// está onde foi posta, vale a desejada; se foi arrastada, vale onde está agora.
pub fn desejada(atual: (i32, i32), ultima: Option<((i32, i32), (i32, i32))>) -> (i32, i32) {
    match ultima {
        Some((queria, aplicada)) if aplicada == atual => queria,
        _ => atual,
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn coloca_nos_quatro_cantos_respeitando_a_margem() {
        let c = |canto| no_canto(canto, (0, 0), (1920, 1032), (128, 128), 16);
        assert_eq!(c(Canto::SuperiorEsquerdo), (16, 16));
        assert_eq!(c(Canto::SuperiorDireito), (1776, 16));
        assert_eq!(c(Canto::InferiorEsquerdo), (16, 888));
        assert_eq!(c(Canto::InferiorDireito), (1776, 888));
    }

    #[test]
    fn funciona_em_monitor_com_origem_negativa_e_escala_de_150() {
        let p = no_canto(
            Canto::InferiorDireito,
            (-2560, -200),
            (2560, 1380),
            (192, 192),
            24,
        );
        assert_eq!(p, (-216, 964));
    }

    #[test]
    fn abre_o_painel_a_esquerda_quando_cabe() {
        let p = ao_lado((1262, 664), (88, 88), (380, 600), (0, 0), (1366, 768), 8);
        assert_eq!(p, (874, 152));
    }

    #[test]
    fn abre_a_direita_e_nao_sai_da_tela() {
        let p = ao_lado((16, 16), (88, 88), (380, 600), (0, 0), (1366, 768), 8);
        assert_eq!(p, (112, 0));
    }

    #[test]
    fn balao_fica_acima_da_raposa_sem_sair_da_tela() {
        // Canto inferior direito: encosta na borda e o rabinho aponta para a raposa.
        let p = do_balao((1262, 664), (88, 88), (240, 84), (0, 0), (1366, 768));
        assert_eq!(p, ((1126, 580), true, 180));
        // Sem espaço em cima: vai para baixo.
        let p = do_balao((16, 16), (88, 88), (240, 84), (0, 0), (1366, 768));
        assert_eq!(p, ((0, 104), false, 60));
        // Monitor à esquerda, em 150%.
        let p = do_balao(
            (-2560, 500),
            (132, 132),
            (360, 126),
            (-2560, 0),
            (2560, 1380),
        );
        assert_eq!(p, ((-2560, 374), true, 66));
    }

    #[test]
    fn percebe_quando_o_balao_cobriria_o_painel() {
        let painel = ((874, 152), (380, 600));
        assert!(cruza(((1126, 580), (240, 84)), painel));
        assert!(!cruza(((1254, 580), (240, 84)), painel));
    }

    #[test]
    fn encolher_devolve_o_painel_ao_lugar_de_antes() {
        let tela = (1366, 728);
        // Perto da base: sobe só o necessário ao crescer e volta ao encolher.
        let queria = desejada((900, 640), None);
        let alto = dentro(queria, (360, 500), (0, 0), tela);
        assert_eq!(alto, (900, 228));
        assert_eq!(desejada(alto, Some((queria, alto))), (900, 640));
        // Arrastado depois de crescer: passa a valer o lugar novo.
        assert_eq!(desejada((100, 50), Some((queria, alto))), (100, 50));
    }

    #[test]
    fn traz_para_dentro_em_monitor_com_origem_negativa() {
        let p = dentro((-2600, -300), (192, 192), (-2560, -200), (2560, 1380));
        assert_eq!(p, (-2560, -200));
    }
}

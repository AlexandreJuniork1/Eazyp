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
        let p = no_canto(Canto::InferiorDireito, (-2560, -200), (2560, 1380), (192, 192), 24);
        assert_eq!(p, (-216, 964));
    }
}

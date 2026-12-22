"""Ponto de entrada do motor de IA. Os provedores entram na Fase 4."""

from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Motor de IA do Eazyp", version="0.1.0")


class Saude(BaseModel):
    """Resposta da verificação de disponibilidade."""

    status: Literal["ok"] = "ok"
    servico: str = "eazyp-motor-ia"


@app.get("/saude", summary="Verifica se o motor está no ar")
def verificar_saude() -> Saude:
    """Permite à API e ao Docker confirmar que o motor está disponível."""
    return Saude()

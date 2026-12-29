"""Atalhos dos testes de perfumes e fotos."""

from typing import Any

from fastapi.testclient import TestClient

from hf.config import Configuracao

NOVO = {"codigo": "HF900", "ref": "Novo Perfume", "notas": "Doce", "genero": "f"}
ROTA = "/api/painel/perfumes"


def no_painel(dono: TestClient, codigo: str) -> dict[str, Any]:
    perfumes = dono.get(ROTA).json()["perfumes"]
    return next(dict(p) for p in perfumes if p["codigo"] == codigo)


def no_site(cliente: TestClient, codigo: str) -> dict[str, Any] | None:
    perfumes = cliente.get("/api/catalogo").json()["perfumes"]
    return next((dict(p) for p in perfumes if p["codigo"] == codigo), None)


def enviar(dono: TestClient, conteudo: bytes, codigo: str = "HF05", nome: str = "a.png") -> Any:
    arquivo = {"arquivo": (nome, conteudo, "image/png")}
    return dono.put(f"{ROTA}/{codigo}/foto", files=arquivo)


def pasta_de_fotos(config: Configuracao, codigo: str) -> list[str]:
    return sorted(arquivo.name for arquivo in (config.dados / "fotos").glob(f"{codigo}-*"))

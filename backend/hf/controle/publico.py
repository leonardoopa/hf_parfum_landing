"""Rotas abertas ao visitante."""

from fastapi import APIRouter, Depends, Response

from hf.controle.cotas import limitar_pedidos
from hf.controle.dependencias import BancoResponde, Catalogo, Config, Pedidos
from hf.modelo.dominio.erros import BancoIndisponivel
from hf.visao.esquemas.catalogo import CatalogoResposta
from hf.visao.esquemas.pedidos import PedidoEntrada, PedidoResposta

rotas = APIRouter()


@rotas.get("/api/catalogo")
def catalogo(servico: Catalogo, config: Config) -> CatalogoResposta:
    return CatalogoResposta.de(
        servico.publico(), whatsapp=config.whatsapp, originais=config.originais
    )


@rotas.post("/api/pedidos", status_code=201, dependencies=[Depends(limitar_pedidos)])
def registrar_pedido(
    entrada: PedidoEntrada, resposta: Response, servico: Pedidos
) -> PedidoResposta:
    codigo, criado = servico.registrar(entrada.para_dominio())
    if not criado:
        resposta.status_code = 200
    return PedidoResposta(codigo=codigo)


@rotas.get("/saude")
def saude(banco_responde: BancoResponde) -> dict[str, bool]:
    if not banco_responde():
        raise BancoIndisponivel
    return {"ok": True}

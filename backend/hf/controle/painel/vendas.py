"""Vendas do painel: as do site e as lançadas."""

from fastapi import APIRouter, Response

from hf.controle.dependencias import Vendas
from hf.controle.painel.parametros import Id
from hf.modelo.dominio.periodo import periodo_entre
from hf.modelo.dominio.vendas import Canal
from hf.visao.esquemas.vendas import (
    Dia,
    NovaVenda,
    PaginaDeVendas,
    VendaEditada,
    VendaResposta,
    ler_cursor,
)

rotas = APIRouter(prefix="/vendas")


@rotas.get("")
def listar(
    servico: Vendas,
    de: Dia | None = None,
    ate: Dia | None = None,
    canal: Canal | None = None,
    antes: str | None = None,
) -> PaginaDeVendas:
    cursor = None if antes is None else ler_cursor(antes)
    return PaginaDeVendas.de(servico.listar(periodo_entre(de, ate), canal, cursor))


@rotas.post("", status_code=201)
def lancar(venda: NovaVenda, resposta: Response, servico: Vendas) -> VendaResposta:
    guardada, criada = servico.lancar(venda.para_dominio(), venda.canal, str(venda.chave))
    if not criada:
        resposta.status_code = 200
    return VendaResposta.model_validate(guardada)


@rotas.put("/{venda_id}")
def editar(venda_id: Id, venda: VendaEditada, servico: Vendas) -> VendaResposta:
    editada = servico.editar(venda_id, venda.para_dominio(), venda.canal)
    return VendaResposta.model_validate(editada)


@rotas.delete("/{venda_id}", status_code=204)
def excluir(venda_id: Id, servico: Vendas) -> None:
    servico.excluir(venda_id)


@rotas.post("/{venda_id}/restaurar")
def restaurar(venda_id: Id, servico: Vendas) -> VendaResposta:
    return VendaResposta.model_validate(servico.restaurar(venda_id))

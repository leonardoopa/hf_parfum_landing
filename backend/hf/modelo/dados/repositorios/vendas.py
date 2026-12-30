"""Vendas no banco. Excluir só marca a venda, para poder desfazer."""

from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from typing import cast

from sqlalchemy import ColumnElement, and_, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload, sessionmaker

from hf.modelo.dados.repositorios.conexao import abrindo
from hf.modelo.dados.repositorios.pedidos import marcar
from hf.modelo.dados.repositorios.perfumes import refs_de
from hf.modelo.dados.tabelas import ItemVendaDB, PedidoDB, VendaDB
from hf.modelo.dominio.erros import ReferenciaRecusada
from hf.modelo.dominio.pedidos import ItemComRef, Tipo
from hf.modelo.dominio.periodo import Periodo, agora
from hf.modelo.dominio.vendas import CANAL_DO_SITE, Canal, CursorDeVendas, DadosDaVenda, Venda


def _itens(dados: DadosDaVenda) -> list[ItemVendaDB]:
    return [ItemVendaDB(perfume_codigo=i.codigo, ml=i.ml, qtd=i.qtd) for i in dados.itens]


def _campos(dados: DadosDaVenda, canal: Canal) -> dict[str, object]:
    return {
        "canal": canal,
        "tipo": dados.tipo,
        "valor": dados.valor,
        "data": dados.data,
        "observacao": dados.observacao,
    }


def _nova_linha(dados: DadosDaVenda, canal: Canal, **origem: object) -> VendaDB:
    return VendaDB(**_campos(dados, canal), **origem, itens=_itens(dados))


def _codigos_dos_pedidos(sessao: Session, linhas: Sequence[VendaDB]) -> dict[int, str]:
    ids = [linha.pedido_id for linha in linhas if linha.pedido_id is not None]
    consulta = select(PedidoDB.id, PedidoDB.codigo).where(PedidoDB.id.in_(ids))
    return {pedido_id: codigo for pedido_id, codigo in sessao.execute(consulta)}


def _item(linha: ItemVendaDB, refs: dict[str, str]) -> ItemComRef:
    return ItemComRef(linha.perfume_codigo, linha.ml, linha.qtd, refs[linha.perfume_codigo])


def _montar(sessao: Session, linhas: Sequence[VendaDB]) -> list[Venda]:
    refs = refs_de(sessao)
    codigos = _codigos_dos_pedidos(sessao, linhas)
    return [
        Venda(
            id=linha.id,
            pedido_codigo=None if linha.pedido_id is None else codigos[linha.pedido_id],
            canal=cast(Canal, linha.canal),
            tipo=cast(Tipo, linha.tipo),
            valor=linha.valor,
            data=linha.data,
            observacao=linha.observacao,
            itens=tuple(_item(i, refs) for i in sorted(linha.itens, key=lambda i: i.id)),
        )
        for linha in linhas
    ]


def _depois_de(cursor: CursorDeVendas) -> ColumnElement[bool]:
    """O que vem depois desta posição na ordem da lista."""
    no_mesmo_dia = and_(VendaDB.data == cursor.data, VendaDB.id < cursor.id)
    return or_(VendaDB.data < cursor.data, no_mesmo_dia)


@contextmanager
def _traduzindo_recusa() -> Iterator[None]:
    try:
        yield
    except IntegrityError as erro:
        raise ReferenciaRecusada from erro


class RepositorioVendasSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def obter(self, venda_id: int) -> Venda | None:
        """Acha também a excluída."""
        return self._uma(VendaDB.id == venda_id)

    def da_chave(self, chave: str) -> Venda | None:
        return self._uma(VendaDB.chave == chave)

    def _uma(self, condicao: ColumnElement[bool]) -> Venda | None:
        with abrindo(self._sessoes) as sessao:
            linha = sessao.scalar(select(VendaDB).where(condicao))
            return None if linha is None else _montar(sessao, [linha])[0]

    def listar(
        self,
        periodo: Periodo | None,
        canal: Canal | None,
        antes: CursorDeVendas | None,
        limite: int,
    ) -> list[Venda]:
        consulta = (
            select(VendaDB)
            .options(selectinload(VendaDB.itens))
            .where(VendaDB.excluida_em.is_(None))
        )
        if periodo is not None:
            consulta = consulta.where(VendaDB.data.between(periodo.de, periodo.ate))
        if canal is not None:
            consulta = consulta.where(VendaDB.canal == canal)
        if antes is not None:
            consulta = consulta.where(_depois_de(antes))
        with abrindo(self._sessoes) as sessao:
            ordem = consulta.order_by(VendaDB.data.desc(), VendaDB.id.desc())
            return _montar(sessao, sessao.scalars(ordem.limit(limite)).all())

    def existe(self, venda_id: int) -> bool:
        with abrindo(self._sessoes) as sessao:
            return sessao.scalar(select(VendaDB.id).where(VendaDB.id == venda_id)) is not None

    def criar(self, dados: DadosDaVenda, canal: Canal, chave: str) -> int | None:
        """Nulo quando o banco recusa: chave já usada ou perfume que não existe mais."""
        with abrindo(self._sessoes) as sessao:
            linha = _nova_linha(dados, canal, chave=chave)
            sessao.add(linha)
            try:
                sessao.commit()
            except IntegrityError:
                return None
            return linha.id

    def fechar_pedido(self, pedido_id: int, dados: DadosDaVenda) -> int | None:
        """Marca o pedido e grava a venda juntos. Nulo quando ele já está vendido ou não existe."""
        with abrindo(self._sessoes) as sessao, _traduzindo_recusa():
            if not marcar(sessao, pedido_id, "vendido", exceto_vendido=True):
                return None
            linha = _nova_linha(dados, CANAL_DO_SITE, pedido_id=pedido_id)
            sessao.add(linha)
            sessao.commit()
            return linha.id

    def editar(self, venda_id: int, canal: Canal, dados: DadosDaVenda) -> bool:
        """Falso quando a venda está excluída."""
        mudanca = update(VendaDB).where(VendaDB.id == venda_id, VendaDB.excluida_em.is_(None))
        with abrindo(self._sessoes) as sessao, _traduzindo_recusa():
            if sessao.scalar(mudanca.values(_campos(dados, canal)).returning(VendaDB.id)) is None:
                return False
            sessao.get_one(VendaDB, venda_id).itens = _itens(dados)
            sessao.commit()
            return True

    def excluir(self, venda_id: int) -> None:
        """Se veio de um pedido, ele volta a aguardar. Excluir de novo não muda nada."""
        mudanca = update(VendaDB).where(VendaDB.id == venda_id, VendaDB.excluida_em.is_(None))
        with abrindo(self._sessoes) as sessao:
            excluida = sessao.execute(
                mudanca.values(excluida_em=agora()).returning(VendaDB.pedido_id)
            ).first()
            if excluida is not None and excluida.pedido_id is not None:
                marcar(sessao, excluida.pedido_id, "aguardando")
            sessao.commit()

    def restaurar(self, venda_id: int) -> bool:
        """Falso quando o pedido dela já ganhou outra venda. Nesse caso nada muda."""
        mudanca = update(VendaDB).where(VendaDB.id == venda_id, VendaDB.excluida_em.is_not(None))
        with abrindo(self._sessoes) as sessao:
            voltou = sessao.execute(
                mudanca.values(excluida_em=None).returning(VendaDB.pedido_id)
            ).first()
            pedido_id = None if voltou is None else voltou.pedido_id
            if pedido_id is not None and not marcar(
                sessao, pedido_id, "vendido", exceto_vendido=True
            ):
                return False
            sessao.commit()
            return True

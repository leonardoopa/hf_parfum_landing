"""Tabelas do banco."""

from datetime import UTC, date, datetime

from sqlalchemy import JSON, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from hf.dados.base import Base, DataHoraUTC


def _agora() -> datetime:
    return datetime.now(UTC)


class PerfumeDB(Base):
    __tablename__ = "perfumes"

    codigo: Mapped[str] = mapped_column(String(6), primary_key=True)
    ref: Mapped[str] = mapped_column(String(120))
    notas: Mapped[str] = mapped_column(String(200))
    genero: Mapped[str] = mapped_column(String(1))
    esgotado: Mapped[list[int]] = mapped_column(JSON, default=list)
    oculto: Mapped[bool] = mapped_column(default=False)
    foto: Mapped[str | None] = mapped_column(String(60))


class PrecoDB(Base):
    __tablename__ = "precos"

    ml: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    centavos: Mapped[int]


class PedidoDB(Base):
    __tablename__ = "pedidos"

    id: Mapped[int] = mapped_column(primary_key=True)
    uid: Mapped[str] = mapped_column(String(36), unique=True)
    codigo: Mapped[str] = mapped_column(String(4), index=True)
    tipo: Mapped[str] = mapped_column(String(7))
    estado: Mapped[str] = mapped_column(String(10), default="aguardando", index=True)
    total: Mapped[int | None]
    total_visto: Mapped[int | None]
    criado_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=_agora)

    itens: Mapped[list["ItemPedidoDB"]] = relationship(cascade="all, delete-orphan")


class ItemPedidoDB(Base):
    __tablename__ = "itens_pedido"

    id: Mapped[int] = mapped_column(primary_key=True)
    pedido_id: Mapped[int] = mapped_column(ForeignKey("pedidos.id", ondelete="CASCADE"), index=True)
    perfume_codigo: Mapped[str] = mapped_column(ForeignKey("perfumes.codigo"), index=True)
    ml: Mapped[int]
    qtd: Mapped[int]
    preco: Mapped[int]


class VendaDB(Base):
    __tablename__ = "vendas"

    id: Mapped[int] = mapped_column(primary_key=True)
    chave: Mapped[str | None] = mapped_column(String(36), unique=True)
    pedido_id: Mapped[int | None] = mapped_column(ForeignKey("pedidos.id"), index=True)
    canal: Mapped[str] = mapped_column(String(9))
    tipo: Mapped[str] = mapped_column(String(7))
    valor: Mapped[int]
    data: Mapped[date] = mapped_column(index=True)
    observacao: Mapped[str] = mapped_column(String(500), default="")
    criado_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=_agora)
    excluida_em: Mapped[datetime | None] = mapped_column(DataHoraUTC)

    itens: Mapped[list["ItemVendaDB"]] = relationship(cascade="all, delete-orphan")


class ItemVendaDB(Base):
    __tablename__ = "itens_venda"

    id: Mapped[int] = mapped_column(primary_key=True)
    venda_id: Mapped[int] = mapped_column(ForeignKey("vendas.id", ondelete="CASCADE"), index=True)
    perfume_codigo: Mapped[str] = mapped_column(ForeignKey("perfumes.codigo"), index=True)
    ml: Mapped[int]
    qtd: Mapped[int]


class ContaDB(Base):
    __tablename__ = "conta"

    id: Mapped[int] = mapped_column(primary_key=True)
    senha_hash: Mapped[str] = mapped_column(String(200))


class SessaoDB(Base):
    __tablename__ = "sessoes"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    criada_em: Mapped[datetime] = mapped_column(DataHoraUTC, default=_agora)
    expira_em: Mapped[datetime] = mapped_column(DataHoraUTC)

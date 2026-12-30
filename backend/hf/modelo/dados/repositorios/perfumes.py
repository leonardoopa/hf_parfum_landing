"""Perfumes e preços no banco."""

from typing import cast

from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from hf.modelo.dados.repositorios.conexao import abrindo
from hf.modelo.dados.tabelas import ItemPedidoDB, ItemVendaDB, PerfumeDB, PrecoDB
from hf.modelo.dominio.catalogo import (
    CodigoRepetido,
    DadosDoPerfume,
    Genero,
    Perfume,
    PerfumeEmUso,
    PerfumeInexistente,
    PerfumeNoPainel,
    Precos,
)


def _para_dominio(linha: PerfumeDB) -> Perfume:
    return Perfume(
        codigo=linha.codigo,
        ref=linha.ref,
        notas=linha.notas,
        genero=cast(Genero, linha.genero),
        esgotado=frozenset(linha.esgotado),
        oculto=linha.oculto,
        foto=linha.foto,
    )


def refs_de(sessao: Session) -> dict[str, str]:
    """Nome atual de cada perfume, para mostrar itens de pedidos e vendas."""
    consulta = select(PerfumeDB.codigo, PerfumeDB.ref)
    return {codigo: ref for codigo, ref in sessao.execute(consulta)}


def _colunas(dados: DadosDoPerfume) -> dict[str, object]:
    return {
        "ref": dados.ref,
        "notas": dados.notas,
        "genero": dados.genero,
        "esgotado": sorted(dados.esgotado),
        "oculto": dados.oculto,
    }


def _codigos_usados(sessao: Session) -> set[str]:
    """Conta também os itens de vendas excluídas."""
    consulta = select(ItemPedidoDB.perfume_codigo).union(select(ItemVendaDB.perfume_codigo))
    return set(sessao.scalars(consulta))


class RepositorioPerfumesSQL:
    def __init__(self, sessoes: sessionmaker[Session]) -> None:
        self._sessoes = sessoes

    def listar(self) -> list[Perfume]:
        # Pelo tamanho antes, para HF100 vir depois de HF99.
        consulta = select(PerfumeDB).order_by(func.length(PerfumeDB.codigo), PerfumeDB.codigo)
        with abrindo(self._sessoes) as sessao:
            return [_para_dominio(linha) for linha in sessao.scalars(consulta)]

    def precos(self) -> Precos:
        with abrindo(self._sessoes) as sessao:
            return {preco.ml: preco.centavos for preco in sessao.scalars(select(PrecoDB))}


class RepositorioPainelPerfumesSQL(RepositorioPerfumesSQL):
    def listar_com_uso(self) -> list[PerfumeNoPainel]:
        perfumes = self.listar()
        with abrindo(self._sessoes) as sessao:
            usados = _codigos_usados(sessao)
        return [PerfumeNoPainel(p, p.codigo in usados) for p in perfumes]

    def um(self, codigo: str) -> PerfumeNoPainel:
        with abrindo(self._sessoes) as sessao:
            linha = sessao.get(PerfumeDB, codigo)
            if linha is None:
                raise PerfumeInexistente
            return PerfumeNoPainel(_para_dominio(linha), codigo in _codigos_usados(sessao))

    def incluir(self, codigo: str, dados: DadosDoPerfume) -> None:
        with abrindo(self._sessoes) as sessao:
            sessao.add(PerfumeDB(codigo=codigo, **_colunas(dados)))
            try:
                sessao.commit()
            except IntegrityError as erro:
                raise CodigoRepetido from erro

    def alterar(self, codigo: str, dados: DadosDoPerfume) -> None:
        with abrindo(self._sessoes) as sessao:
            linha = sessao.get(PerfumeDB, codigo)
            if linha is None:
                raise PerfumeInexistente
            for coluna, valor in _colunas(dados).items():
                setattr(linha, coluna, valor)
            sessao.commit()

    def apagar(self, codigo: str) -> str | None:
        """Devolve o nome da foto que o perfume tinha."""
        comando = delete(PerfumeDB).where(PerfumeDB.codigo == codigo).returning(PerfumeDB.foto)
        with abrindo(self._sessoes) as sessao:
            try:
                # As chaves estrangeiras recusam, mesmo com um pedido chegando agora.
                apagado = sessao.execute(comando).first()
            except IntegrityError as erro:
                raise PerfumeEmUso from erro
            if apagado is None:
                raise PerfumeInexistente
            sessao.commit()
            return cast(str | None, apagado.foto)

    def trocar_foto(self, codigo: str, nome: str | None) -> str | None:
        """Devolve o nome da foto anterior."""
        do_perfume = PerfumeDB.codigo == codigo
        with abrindo(self._sessoes) as sessao:
            # Escrever antes de ler: outra troca espera, e cada uma vê a foto que substituiu.
            sessao.execute(update(PerfumeDB).where(do_perfume).values(codigo=codigo))
            linha = sessao.scalars(select(PerfumeDB).where(do_perfume)).first()
            if linha is None:
                raise PerfumeInexistente
            anterior, linha.foto = linha.foto, nome
            sessao.commit()
            return anterior

    def guardar_precos(self, precos: Precos) -> None:
        with abrindo(self._sessoes) as sessao:
            for ml, centavos in precos.items():
                sessao.merge(PrecoDB(ml=ml, centavos=centavos))
            sessao.commit()

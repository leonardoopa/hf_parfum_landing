"""Liga as peças: o único lugar que escolhe qual repositório atende cada caso de uso."""

import secrets
from functools import partial

from sqlalchemy.orm import Session, sessionmaker

from hf.config import Configuracao
from hf.controle.dependencias import Servicos
from hf.modelo.dados.base import banco_responde, criar_sessoes, migrar
from hf.modelo.dados.repositorios.contas import RepositorioContasSQL
from hf.modelo.dados.repositorios.pedidos import RepositorioPainelPedidosSQL, RepositorioPedidosSQL
from hf.modelo.dados.repositorios.perfumes import (
    RepositorioPainelPerfumesSQL,
    RepositorioPerfumesSQL,
)
from hf.modelo.dados.repositorios.resumo import RepositorioResumoSQL
from hf.modelo.dados.repositorios.vendas import RepositorioVendasSQL
from hf.modelo.dados.semente import semear
from hf.modelo.servicos.acesso import ServicoAcesso
from hf.modelo.servicos.catalogo import ServicoCatalogo
from hf.modelo.servicos.fotos import GuardaDeFotos
from hf.modelo.servicos.pedidos import ServicoPainelPedidos, ServicoPedidos
from hf.modelo.servicos.perfumes import ServicoPerfumes
from hf.modelo.servicos.resumo import ServicoResumo
from hf.modelo.servicos.vendas import ServicoVendas


def preparar_banco(config: Configuracao) -> sessionmaker[Session]:
    migrar(config.banco)
    sessoes = criar_sessoes(config.banco)
    with sessoes() as sessao:
        semear(sessao, config.pasta_das_fotos)
    return sessoes


def montar_servico_acesso(config: Configuracao, sessoes: sessionmaker[Session]) -> ServicoAcesso:
    # Sem HF_CHAVE (só fora de produção) a chave vale até o servidor reiniciar.
    chave = config.chave or secrets.token_urlsafe(32)
    return ServicoAcesso(RepositorioContasSQL(sessoes), chave)


def montar_servicos(config: Configuracao, sessoes: sessionmaker[Session]) -> Servicos:
    perfumes = RepositorioPerfumesSQL(sessoes)
    pedidos = RepositorioPainelPedidosSQL(sessoes)
    fotos = GuardaDeFotos(config.pasta_das_fotos)
    return Servicos(
        acesso=montar_servico_acesso(config, sessoes),
        catalogo=ServicoCatalogo(perfumes, config.originais),
        painel_pedidos=ServicoPainelPedidos(pedidos),
        pedidos=ServicoPedidos(RepositorioPedidosSQL(sessoes), perfumes),
        perfumes=ServicoPerfumes(RepositorioPainelPerfumesSQL(sessoes), fotos, config.originais),
        resumo=ServicoResumo(RepositorioResumoSQL(sessoes)),
        vendas=ServicoVendas(RepositorioVendasSQL(sessoes), perfumes, pedidos),
        banco_responde=partial(banco_responde, sessoes),
    )

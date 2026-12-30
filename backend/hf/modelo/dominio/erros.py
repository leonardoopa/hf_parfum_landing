"""Falhas que o resto do sistema sabe explicar. Quem responde decide o código HTTP de cada uma."""


class ErroDeNegocio(Exception):
    """O que foi pedido não vale. `mensagem` vai para a tela como está."""

    def __init__(self, mensagem: str, campo: str | None = None) -> None:
        super().__init__(mensagem)
        self.mensagem = mensagem
        self.campo = campo


class NaoEncontrado(ErroDeNegocio):
    """O que foi pedido não existe."""


class Conflito(ErroDeNegocio):
    """O pedido está certo, mas não combina com o estado atual."""


class CredencialRecusada(ErroDeNegocio):
    """Falta entrar, ou a senha está errada."""


class GrandeDemais(ErroDeNegocio):
    """O que foi enviado passa do tamanho aceito."""


class BancoIndisponivel(Exception):
    """O banco não respondeu."""


class ReferenciaRecusada(Exception):
    """O banco recusou a gravação porque algo referido não existe mais."""

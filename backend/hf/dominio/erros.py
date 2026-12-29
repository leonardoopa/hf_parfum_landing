"""Falhas que o resto do sistema sabe explicar."""


class ErroDeNegocio(Exception):
    def __init__(self, mensagem: str, campo: str | None = None, status: int = 422) -> None:
        super().__init__(mensagem)
        self.mensagem = mensagem
        self.campo = campo
        self.status = status


class BancoIndisponivel(Exception):
    """O banco não respondeu."""


class ReferenciaRecusada(Exception):
    """O banco recusou a gravação porque algo referido não existe mais."""

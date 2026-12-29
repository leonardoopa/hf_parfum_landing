"""Números que chegam pelo endereço."""

from typing import Annotated

from pydantic import Field

# O maior inteiro que o banco guarda: acima disso a consulta nem roda.
Id = Annotated[int, Field(ge=1, le=2**63 - 1)]

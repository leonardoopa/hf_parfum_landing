"""Junta as rotas do painel. O que entra em `painel` já nasce protegido."""

from fastapi import APIRouter, Depends

from hf.controle.painel import acesso, pedidos, perfumes, resumo, vendas
from hf.controle.painel.protecao import exige_origem, exige_sessao

PREFIXO = "/api/painel"

painel = APIRouter(prefix=PREFIXO, dependencies=[Depends(exige_sessao), Depends(exige_origem)])
painel.include_router(acesso.rotas)
painel.include_router(pedidos.rotas)
painel.include_router(vendas.rotas)
painel.include_router(resumo.rotas)
painel.include_router(perfumes.rotas)

portaria = APIRouter(prefix=PREFIXO, dependencies=[Depends(exige_origem)])
portaria.include_router(acesso.porta)

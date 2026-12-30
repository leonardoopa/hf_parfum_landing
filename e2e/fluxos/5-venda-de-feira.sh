#!/usr/bin/env bash
# O dono lança no painel uma venda feita na feira e a vê na lista e no resumo.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

observacao="Vendida na feira, no $TELA"

abrir_navegador
entrar_no_painel
antes=$(total_do_resumo)

clicar link Vendas
esperar_texto "Este mês"
clicar link "Nova venda"
esperar_texto "Acrescentar perfume"

preencher "Acrescentar perfume" HF05
clicar button "Acrescentar HF05 100 mL"
preencher "Acrescentar perfume" HF22
clicar button "Acrescentar HF22 30 mL"
esperar "o valor sugerido não apareceu" \
  "[...document.querySelectorAll('dialog input')].some((campo) => campo.value === '179,80')"
clicar button Feira
preencher "Observação, se quiser" "$observacao"
clicar button "Salvar venda"

esperar_texto "$observacao"
venda=$(navegador eval "[...document.querySelectorAll('ul[aria-label=Vendas] > li')]
  .find((linha) => linha.innerText.includes('$observacao')).innerText.replaceAll('\\u00a0', ' ')")
contem "venda na lista" "$venda" "R\$ 179,80"
contem "venda na lista" "$venda" "Feira. Varejo"
contem "venda na lista" "$venda" "2 unidades"

clicar link Resumo
esperar_texto "Total vendido"
igual "total do resumo, em centavos" $((antes + 17980)) "$(total_do_resumo)"
contem "divisão por canal" "$(texto_de main)" "Feira"

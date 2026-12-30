#!/usr/bin/env bash
# O dono muda o preço de 100 mL e esgota um tamanho; a visitante vê as duas coisas na página.
# No fim, tudo volta ao que era.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

chave="HF22 30 mL esgotado"

mudar_preco_de_100() { # reais
  abrir /painel/ajustes
  preencher "Preço de 100 mL" "$1"
  clicar button "Salvar preços"
  esperar_texto "Preços salvos."
}

marcar_esgotado() { # true ou false
  abrir /painel/perfumes
  preencher "Procurar perfume" HF22
  esperar_texto "1 perfume"
  [ "$(atributo_de switch "$chave" aria-checked)" = "$1" ] || clicar switch "$chave"
  esperar "a chave de esgotado não gravou" \
    "document.querySelector('[aria-label=\"$chave\"]').matches('[aria-checked=$1]:not([aria-disabled=true])')"
}

ver_hf22_na_pagina() {
  abrir /
  preencher "Nome, código ou cheiro" scandal
  esperar_texto "Scandal"
}

cartao() { texto_de "ul.catalogo-lista"; }

abrir_navegador
entrar_no_painel

mudar_preco_de_100 135
marcar_esgotado true

ver_hf22_na_pagina
contem "preço novo no cartão" "$(cartao)" "R\$ 135"
contem "tamanho esgotado no cartão" "$(cartao)" "Esgotado"
contem "preço novo na abertura" "$(texto_de main)" "R\$ 135"

abrir_escolha HF22 Scandal
igual "30 mL do HF22 travado" true \
  "$(navegador eval "document.querySelectorAll('dialog[open] input[type=radio]')[1].disabled")"
clicar button "Pôr na sacola, R\$ 135"
clicar button "Sacola 1 unidade"
contem "total com o preço novo" "$(texto_de 'dialog[open]')" "R\$ 135"

mudar_preco_de_100 129,90
marcar_esgotado false

ver_hf22_na_pagina
contem "preço de volta" "$(cartao)" "R\$ 129,90"
nao_contem "nada esgotado" "$(cartao)" "Esgotado"

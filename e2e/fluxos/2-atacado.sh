#!/usr/bin/env bash
# Passando de 9 para 10 unidades o total some. Depois, um pedido montado na página de atacado,
# onde nenhum preço aparece.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

sem_preco_na_pagina() { # quando
  igual "R\$ no atacado, $1" false \
    "$(navegador eval "document.body.innerHTML.includes('R\$') || document.body.innerText.includes('R\$')")"
}

conferir_sacola_sem_preco() { # unidades
  clicar button "Sacola $1 unidades"
  contem "sacola aberta" "$(texto_de 'dialog[open]')" "HF05"
  sem_preco_na_pagina "com a sacola aberta e $1 unidades"
  clicar button Fechar
}

abrir_navegador
abrir /

clicar button "100 mL R\$ 120 : pôr HF05 na sacola"
clicar button "Sacola 1 unidade"
preencher "Quantidade de HF05 de 100 mL" 9
esperar_texto "Falta 1 para o preço de atacado."
contem "total com 9" "$(texto_de 'dialog[open]')" "R\$ 1.080"

clicar button "Aumentar HF05 de 100 mL"
esperar_texto "O preço de atacado é melhor"
sacola=$(texto_de 'dialog[open]')
nao_contem "sacola com 10" "$sacola" "R\$"
contem "sacola com 10" "$sacola" "Atacado"
mensagem=$(mensagem_de "$(atributo_de link "Enviar pelo WhatsApp" href)")
codigo=$(codigo_de "$mensagem")
igual "mensagem com 10 na sacola" "Oi, HF! Quero comprar no atacado:

HF05 (ref. Sauvage Dior), 100 mL: 10

Total: 10 unidades. Pode me passar o valor por unidade?
Pedido $codigo" "$mensagem"
clicar button Fechar

clicar link Atacado
esperar_texto "Atacado a partir de 10 unidades."

preencher "Quantidade de HF05 Sauvage Dior de 100 mL" 9
esperar_texto "Falta 1 para enviar."
sem_preco_na_pagina "com 9 unidades"
conferir_sacola_sem_preco 9
igual "envio travado com 9" true "$(atributo_de link "Enviar pedido" aria-disabled)"
igual "link de envio com 9" "" "$(atributo_de link "Enviar pedido" href)"

preencher "Quantidade de HF22 Scandal de 30 mL" 1
esperar_texto "Pronto para enviar."
sem_preco_na_pagina "com 10 unidades"
conferir_sacola_sem_preco 10

mensagem=$(mensagem_de "$(atributo_de link "Enviar pedido" href)")
codigo=$(codigo_de "$mensagem")
igual "mensagem do atacado" "Oi, HF! Quero comprar no atacado:

HF05 (ref. Sauvage Dior), 100 mL: 9
HF22 (ref. Scandal), 30 mL: 1

Total: 10 unidades. Pode me passar o valor por unidade?
Pedido $codigo" "$mensagem"

enviar "Enviar pedido"
esperar_texto "Pedido $codigo aberto no WhatsApp"
sem_preco_na_pagina "depois do envio"

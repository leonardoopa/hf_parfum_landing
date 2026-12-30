#!/usr/bin/env bash
# De 9 para 10 unidades o preço passa a ser o de atacado. Depois, um pedido montado na página de
# atacado, onde o preço de varejo nunca aparece e o do 30 mL fica a combinar.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

sem_preco_de_varejo() { # quando
  igual "preço de varejo no atacado, $1" false \
    "$(navegador eval "/R\\$\\s(130|50|1\\.170)(?![\\d,])/.test(document.body.innerText)")"
}

conferir_sacola() { # unidades texto_esperado
  clicar button "Sacola $1 unidades"
  contem "sacola aberta com $1" "$(texto_de 'dialog[open]')" "$2"
  sem_preco_de_varejo "com a sacola aberta e $1 unidades"
  clicar button Fechar
}

abrir_navegador
abrir /

por_na_sacola HF05 "Sauvage Dior" 100 130
clicar button "Sacola 1 unidade"
preencher "Quantidade de HF05 de 100 mL" 9
esperar_texto "Falta 1 para o preço de atacado."
contem "total com 9" "$(texto_de 'dialog[open]')" "R\$ 1.170"

clicar button "Aumentar HF05 de 100 mL"
esperar_texto "Preço de atacado: 100 mL por R\$ 59,90."
sacola=$(texto_de 'dialog[open]')
contem "sacola com 10" "$sacola" "R\$ 599"
nao_contem "sacola com 10" "$sacola" "R\$ 1."
mensagem=$(mensagem_de "$(atributo_de link "Enviar pelo WhatsApp" href)")
codigo=$(codigo_de "$mensagem")
igual "mensagem com 10 na sacola" "Olá, HF Parfum! Quero fazer este pedido no atacado:

*100 mL* (R\$ 59,90 cada)
10x HF05, ref. Sauvage Dior

*Total: R\$ 599* (10 unidades)

Como combinamos o pagamento e a entrega?

Pedido $codigo" "$mensagem"
clicar button Fechar

clicar link Atacado
esperar_texto "Seja um revendedor."
contem "preço na página" "$(texto_de .preco-atacado)" "R\$ 59,90"

preencher "Quantidade de HF05 Sauvage Dior de 100 mL" 9
esperar_texto "Falta 1 para enviar."
sem_preco_de_varejo "com 9 unidades"
conferir_sacola 9 "R\$ 539,10"
igual "envio travado com 9" true "$(atributo_de link "Enviar pedido" aria-disabled)"
igual "link de envio com 9" "" "$(atributo_de link "Enviar pedido" href)"

preencher "Quantidade de HF22 Scandal de 30 mL" 1
esperar_texto "R\$ 539,10 + 30 mL"
sem_preco_de_varejo "com 10 unidades"
conferir_sacola 10 "O valor do 30 mL a loja informa no WhatsApp."

mensagem=$(mensagem_de "$(atributo_de link "Enviar pedido" href)")
codigo=$(codigo_de "$mensagem")
igual "mensagem do atacado" "Olá, HF Parfum! Quero fazer este pedido no atacado:

*100 mL* (R\$ 59,90 cada)
9x HF05, ref. Sauvage Dior

*30 mL* (valor a combinar)
1x HF22, ref. Scandal

*Total: R\$ 539,10 + 30 mL* (10 unidades)

Qual é o valor do 30 mL? Quero combinar também o pagamento e a entrega.

Pedido $codigo" "$mensagem"

enviar "Enviar pedido"
esperar_texto "Pedido $codigo aberto no WhatsApp"
sem_preco_de_varejo "depois do envio"

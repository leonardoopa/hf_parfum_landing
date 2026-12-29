#!/usr/bin/env bash
# O registro de pedidos está fora do ar: o WhatsApp abre do mesmo jeito e a sacola fica cheia.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

abrir_navegador
navegador network route '*/api/pedidos' --abort >/dev/null
abrir /

clicar button "100 mL R\$ 120 : pôr HF05 na sacola"
clicar button "Sacola 1 unidade"

link=$(atributo_de link "Enviar pelo WhatsApp" href)
codigo=$(codigo_de "$(mensagem_de "$link")")
navegador network requests --clear >/dev/null
enviar "Enviar pelo WhatsApp"
esperar_texto "Pedido $codigo aberto no WhatsApp"

tentativas=$(registros_de_pedido)
igual "o envio tentou registrar e nenhuma tentativa passou" true \
  "$(jq 'length > 0 and all(.error != null)' <<<"$tentativas")"

nao_contem "tela depois da falha" "$(texto_de 'dialog[open]')" "Erro"
contem "sacola continua cheia" "$(texto_de 'dialog[open]')" "1 unidade"
igual "o link continua o mesmo" "$link" "$(atributo_de link "Enviar pelo WhatsApp" href)"

navegador reload >/dev/null
clicar button "Sacola 1 unidade"
igual "o link depois de recarregar" "$link" "$(atributo_de link "Enviar pelo WhatsApp" href)"

#!/usr/bin/env bash
# Uma visitante procura um perfume, olha o original, põe na sacola e envia pelo WhatsApp.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

original="Ver o original: Sauvage Dior, HF05"
foto_a_vista="[...document.querySelectorAll('button[aria-label=\"$original\"] img')]
  .some((foto) => foto.complete && getComputedStyle(foto).opacity === '1')"

abrir_navegador
abrir /

preencher "Nome, código ou cheiro" sauvage
esperar_texto "Sauvage Elixir"

if [ "$TELA" = celular ]; then
  clicar button "$original"
  igual "cartão aberto pelo toque" true "$(atributo_de button "$original" aria-pressed)"
else
  navegador find role button hover --name "$original" --exact >/dev/null
fi
esperar "a foto do original não apareceu" "$foto_a_vista"
contem "nome do original" "$(texto_de "button[aria-label=\"$original\"]")" "Original: Sauvage Dior"

clicar button "100 mL R\$ 120 : pôr HF05 na sacola"
preencher "Nome, código ou cheiro" scandal
clicar button "30 mL R\$ 50 : pôr HF22 na sacola"
clicar button "Sacola 2 unidades"

mensagem=$(mensagem_de "$(atributo_de link "Enviar pelo WhatsApp" href)")
codigo=$(codigo_de "$mensagem")
igual "mensagem do pedido" "Oi, HF! Quero fazer este pedido:

HF05 (ref. Sauvage Dior), 100 mL: 1
HF22 (ref. Scandal), 30 mL: 1

Total: R\$ 170
Pedido $codigo" "$mensagem"

enviar "Enviar pelo WhatsApp"
esperar_texto "Pedido $codigo aberto no WhatsApp"
contem "sacola depois do envio" "$(texto_de 'dialog[open]')" "2 unidades"

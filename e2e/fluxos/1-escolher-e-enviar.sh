#!/usr/bin/env bash
# Uma visitante procura um perfume, vê em qual ele foi inspirado, escolhe o tamanho e envia pelo
# WhatsApp.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

abrir_navegador
abrir /

preencher "Nome, código ou cheiro" sauvage
esperar_texto "Sauvage Elixir"

if [ "$TELA" = computador ]; then
  navegador hover "ul.catalogo-lista li:first-child" >/dev/null
  esperar "a foto da inspiração não apareceu com o cursor" \
    "getComputedStyle(document.querySelector('.palco-inspiracao')).opacity === '1'"
fi

abrir_escolha HF05 "Sauvage Dior"
esperar "a foto da inspiração não apareceu na escolha" \
  "document.querySelector('dialog[open] figure img')?.naturalWidth > 0"
contem "escolha aberta" "$(texto_de 'dialog[open]')" "Inspirado em Sauvage Dior"
clicar button Fechar

por_na_sacola HF05 "Sauvage Dior" 100 129,90
preencher "Nome, código ou cheiro" scandal
por_na_sacola HF22 Scandal 30 49,90
clicar button "Sacola 2 unidades"

mensagem=$(mensagem_de "$(atributo_de link "Enviar pelo WhatsApp" href)")
codigo=$(codigo_de "$mensagem")
igual "mensagem do pedido" "Olá, HF Parfum! Quero fazer este pedido:

*100 mL* (R\$ 129,90 cada)
1x HF05, ref. Sauvage Dior

*30 mL* (R\$ 49,90 cada)
1x HF22, ref. Scandal

*Total: R\$ 179,80* (2 unidades)

Como combinamos o pagamento e a entrega?

Pedido $codigo" "$mensagem"

enviar "Enviar pelo WhatsApp"
esperar_texto "Pedido $codigo aberto no WhatsApp"
contem "sacola depois do envio" "$(texto_de 'dialog[open]')" "2 unidades"

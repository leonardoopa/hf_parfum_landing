#!/usr/bin/env bash
# O dono acha no painel, pelo código, o pedido feito no site, marca como vendido e vê o total
# do resumo subir exatamente o valor dele.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

abrir_navegador
entrar_no_painel
antes=$(total_do_resumo)

abrir /
abrir_escolha HF05 "Sauvage Dior"
clicar radio "30 mL R\$ 49,90"
clicar button "Aumentar HF05 de 30 mL"
clicar button "Pôr na sacola, R\$ 99,80"
esperar_texto "2 unidades de HF05, 30 mL, na sacola."
clicar button "Sacola 2 unidades"
codigo=$(codigo_de "$(mensagem_de "$(atributo_de link "Enviar pelo WhatsApp" href)")")
navegador network requests --clear >/dev/null
enviar "Enviar pelo WhatsApp"
esperar_texto "Pedido $codigo aberto no WhatsApp"
esperar_registro

abrir /painel/pedidos
preencher "Procurar pelo código" "$codigo"
esperar "a busca não isolou o pedido $codigo" \
  "[...document.querySelectorAll('main h2')].map((h) => h.textContent).join() === '$codigo'"
pedido=$(texto_de 'ul[aria-label="Pedidos"]')
contem "pedido achado" "$pedido" "R\$ 99,80"
contem "pedido achado" "$pedido" "Aguardando"

clicar button Vendido
esperar_texto "Conferir venda"
clicar button "Confirmar venda"
esperar_texto "Pedido $codigo vendido por"
contem "estado do pedido" "$(texto_de 'ul[aria-label="Pedidos"]')" "Vendido"

clicar link Resumo
esperar_texto "Total vendido"
igual "total do resumo, em centavos" $((antes + 9980)) "$(total_do_resumo)"

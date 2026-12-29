#!/usr/bin/env bash
# O dono acha no painel, pelo código, o pedido feito no site, marca como vendido e vê o total
# do resumo subir exatamente o valor dele.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

# Total vendido no resumo, em centavos.
total_do_resumo() {
  esperar "o resumo não carregou" \
    "/Total vendido|Nenhuma venda neste período/.test(document.querySelector('main').innerText) \
     && !document.querySelector('main [aria-busy=true]')"
  navegador eval "(() => {
    const texto = document.querySelector('main').innerText;
    const valor = /Total vendido\s+R\\$\s([\d.]+(,\d\d)?)/.exec(texto)?.[1] ?? '0';
    return Math.round(Number(valor.replaceAll('.', '').replace(',', '.')) * 100);
  })()"
}

abrir_navegador
entrar_no_painel
antes=$(total_do_resumo)

abrir /
clicar button "30 mL R\$ 50 : pôr HF05 na sacola"
clicar button "30 mL (1) R\$ 50 : pôr HF05 na sacola"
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
contem "pedido achado" "$pedido" "R\$ 100"
contem "pedido achado" "$pedido" "Aguardando"

clicar button Vendido
esperar_texto "Conferir venda"
clicar button "Confirmar venda"
esperar_texto "Pedido $codigo vendido por"
contem "estado do pedido" "$(texto_de 'ul[aria-label="Pedidos"]')" "Vendido"

clicar link Resumo
esperar_texto "Total vendido"
igual "total do resumo, em centavos" $((antes + 10000)) "$(total_do_resumo)"

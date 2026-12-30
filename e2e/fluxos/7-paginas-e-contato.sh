#!/usr/bin/env bash
# A visitante anda pelas páginas do catálogo e acha os contatos da loja nas duas abas.
# shellcheck source=../comum.sh
source "$(dirname "$0")/../comum.sh"

cartoes() { navegador eval "document.querySelectorAll('ul.catalogo-lista > li').length"; }

conferir_conversa() { # texto_da_mensagem
  igual "mensagem da conversa" "$1" \
    "$(mensagem_de "$(atributo_de link "Falar com a loja no WhatsApp (abre em outra aba)" href)")"
}

baloes_visiveis() { # true ou false
  esperar "balões visíveis devia ser $1 em $(navegador eval scrollY) px" \
    "document.querySelector('.baloes').checkVisibility({ visibilityProperty: true }) === $1"
}

rolar() { # pixels
  navegador eval "scrollBy({ top: $1, behavior: 'instant' })" >/dev/null
}

conferir_baloes_no_catalogo() {
  local descendo=true
  [ "$TELA" = computador ] || descendo=false
  navegador eval "document.querySelector('.catalogo-lista')
    .scrollIntoView({ block: 'start', behavior: 'instant' })" >/dev/null
  rolar 200
  baloes_visiveis "$descendo"
  conferir_folga "catálogo, descendo"
  rolar -100
  baloes_visiveis true
}

conferir_instagram() {
  igual "balão do Instagram" "https://www.instagram.com/hfparfum_1/" \
    "$(atributo_de link "Instagram da HF Parfum, @hfparfum_1 (abre em outra aba)" href)"
}

abrir_navegador
[ "$TELA" = computador ] || navegador set viewport 360 640 >/dev/null
abrir /
conferir_folga "abertura"
conferir_conversa "Olá, HF Parfum! Estou vendo os perfumes no site e tenho uma dúvida:"
conferir_instagram
conferir_baloes_no_catalogo
contem "abertura" "$(texto_de main)" "+50 mil clientes atendidos"

igual "perfumes na página 1" 12 "$(cartoes)"
clicar link "Página 5"
esperar "a página 5 não abriu" "location.search === '?pagina=5'"
igual "perfumes na página 5" 4 "$(cartoes)"
clicar link Anterior
esperar "Anterior não levou à 4" "location.search === '?pagina=4'"
navegador back >/dev/null
esperar "Voltar não levou à 5" "location.search === '?pagina=5'"
igual "perfumes depois de voltar" 4 "$(cartoes)"

preencher "Nome, código ou cheiro" sauvage
esperar "a busca não voltou ao começo" "location.search === ''"
esperar_texto "Sauvage Elixir"

abrir "/?pagina=99"
igual "perfumes em página que não existe" 4 "$(cartoes)"
esperar "o link de uma página não caiu no catálogo" \
  "document.querySelector('#perfumes').getBoundingClientRect().top < innerHeight / 2"
nao_contem "texto do site" "$(navegador eval "document.body.innerText.toLowerCase()")" "original"

clicar link "Quero revender"
esperar_texto "Seja um revendedor."
conferir_folga "atacado"
conferir_conversa "Olá, HF Parfum! Vi o atacado no site e quero ser um revendedor. Como eu começo?"

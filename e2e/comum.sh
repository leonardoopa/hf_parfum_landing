#!/usr/bin/env bash
# Ajudantes dos fluxos. Cada fluxo roda sozinho, com BASE, TELA, HF_E2E_SENHA,
# HF_E2E_WHATSAPP e AGENT_BROWSER_SESSION postos por executar.sh.
set -euo pipefail

: "${BASE:?}" "${TELA:?}" "${AGENT_BROWSER_SESSION:?}"

E2E=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# Fora do ambiente, para o navegador não herdar a senha.
SENHA=${HF_E2E_SENHA:-}
unset HF_E2E_SENHA
export AGENT_BROWSER_INIT_SCRIPTS="$E2E/sem-whatsapp.js"
export AGENT_BROWSER_DEFAULT_TIMEOUT=15000

navegador() { agent-browser "$@"; }

falhar() {
  echo "falhou: $*" >&2
  exit 1
}

igual() { # o_que esperado obtido
  [ "$2" = "$3" ] || falhar "$1: esperado '$2', veio '$3'"
}

contem() { # o_que texto trecho
  case "$2" in *"$3"*) ;; *) falhar "$1: falta '$3' em '$2'" ;; esac
}

nao_contem() { # o_que texto trecho
  case "$2" in *"$3"*) falhar "$1: não devia haver '$3' em '$2'" ;; esac
}

# Celular com toque e sem cursor; computador com cursor.
abrir_navegador() {
  navegador open about:blank >/dev/null
  if [ "$TELA" = celular ]; then
    navegador set device "iPhone 14" >/dev/null
  else
    navegador set viewport 1440 900 >/dev/null
  fi
  navegador network route '*wa.me*' --abort >/dev/null
  navegador network route '*api.whatsapp.com*' --abort >/dev/null
}

# Chamada à API de dentro da página, com a sessão do painel.
api() { # método caminho corpo estado_esperado
  local estado
  estado=$(navegador eval "fetch('$2', { method: '$1', body: JSON.stringify($3),
    headers: { 'Content-Type': 'application/json' } }).then((r) => r.status)")
  igual "resposta de $1 $2" "$4" "$estado"
}

abrir() { navegador open "$BASE$1" >/dev/null; }

esperar() { # o_que expressão_js
  navegador wait --fn "$2" >/dev/null || falhar "$1"
}

# O espaço que não quebra a linha, como o de "R$ 129,90", conta como espaço.
esperar_texto() {
  local trecho
  trecho=$(jq -n --arg trecho "$1" '$trecho')
  esperar "não apareceu o texto '$1'" \
    "document.body.innerText.replace(/\\s/g, ' ').includes($trecho)"
}

# A sacola e as folhas do painel entram deslizando: um toque no meio do caminho erra o alvo.
# Em máquina lenta a animação demora a começar, então a posição tem de se repetir em duas leituras.
assentar() {
  esperar "o diálogo não parou de se mexer" "(() => {
    const abertos = [...document.querySelectorAll('dialog[open]')];
    const lugar = abertos.map((d) => JSON.stringify(d.getBoundingClientRect())).join();
    const parado = window.lugarDoDialogo === lugar;
    window.lugarDoDialogo = lugar;
    return parado && abertos.every((d) => d.getAnimations({ subtree: true }).length === 0);
  })()"
}

# O que a tela ainda está carregando aparece em instantes.
insistir() { # comando...
  local _
  for _ in $(seq 60); do
    "$@" >/dev/null 2>&1 && return 0
    sleep 0.25
  done
  return 1
}

clicar() { # papel nome_exato
  assentar
  insistir navegador find role "$1" click --name "$2" --exact ||
    falhar "não foi possível clicar no $1 '$2'"
}

preencher() { # rótulo valor
  assentar
  insistir navegador find label "$1" fill "$2" --exact || falhar "não há o campo '$1'"
}

texto_de() { navegador get text "$1"; }

abrir_escolha() { # código referência
  clicar button "$1, inspirado em $2. Escolher tamanho"
  assentar
}

# Escolhe o tamanho e põe uma unidade na sacola, conferindo o preço escrito no botão.
por_na_sacola() { # código referência ml reais
  abrir_escolha "$1" "$2"
  clicar radio "$3 mL R\$ $4"
  clicar button "Pôr na sacola, R\$ $4"
  esperar_texto "$1 de $3 mL na sacola."
}

# Em aspas simples: o bash do macOS se perde com chaves de JavaScript em aspas aninhadas.
BOTOES_SOB_OS_BALOES='(() => {
  const caixa = (e) => e.getBoundingClientRect();
  const baloes = [...document.querySelectorAll(".baloes a")]
    .filter((e) => e.checkVisibility({ visibilityProperty: true }))
    .map(caixa);
  return [...document.querySelectorAll("main :is(a, button, input), header :is(a, button)")]
    .filter((e) => e.checkVisibility({ opacityProperty: true }))
    .filter((e) => baloes.some((b) => {
      const c = caixa(e);
      return c.width && c.left < b.right && c.right > b.left && c.top < b.bottom && c.bottom > b.top;
    }))
    .map((e) => e.textContent.trim() || e.ariaLabel)
    .join("; ");
})()'

# A página não rola de lado, e os balões não param em cima de nada que se toca.
conferir_folga() { # tela
  igual "rolagem de lado em $1" 0 \
    "$(navegador eval "document.documentElement.scrollWidth - document.documentElement.clientWidth")"
  igual "botões sob os balões em $1" '""' \
    "$(navegador eval --json "$BOTOES_SOB_OS_BALOES" | jq '.data.result')"
}

# Atributo do elemento achado por papel e nome. Vazio se o atributo não existe.
atributo_de() { # papel nome_exato atributo
  local ref
  ref=$(navegador snapshot --json | jq -r --arg papel "$1" --arg nome "$2" \
    'first(.data.refs | to_entries[] | select(.value.role == $papel and .value.name == $nome).key)')
  [ -n "$ref" ] || falhar "não há $1 '$2' na tela"
  navegador get attr "@$ref" "$3"
}

decodificar() {
  local cifrado=${1//+/ }
  printf '%b' "${cifrado//%/\\x}"
}

# Confere o número e devolve o texto da mensagem, sem abrir o link.
mensagem_de() { # href
  local inicio="https://wa.me/${HF_E2E_WHATSAPP:?}?text="
  case "$1" in "$inicio"*) ;; *) falhar "link fora do esperado: '$1'" ;; esac
  decodificar "${1#"$inicio"}"
}

codigo_de() { # mensagem
  local codigo=${1##*Pedido }
  [[ $codigo =~ ^[A-HJKMNP-Z2-9]{4}$ ]] || falhar "código de pedido estranho: '$codigo'"
  echo "$codigo"
}

# Toca no link de envio e confere que a página ficou onde estava, numa só aba.
enviar() { # nome_do_link
  local antes
  antes=$(navegador get url)
  clicar link "$1"
  igual "abas abertas depois de enviar" 1 "$(navegador tab list --json | jq '.data.tabs | length')"
  igual "endereço depois de enviar" "$antes" "$(navegador get url)"
}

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

# As tentativas de gravar pedido que o navegador fez, em JSON.
registros_de_pedido() {
  navegador network requests --filter /api/pedidos --json |
    jq -c '[.data.requests[] | select(.method == "POST")]'
}

esperar_registro() {
  local tentativa
  for tentativa in $(seq 40); do
    registros_de_pedido | jq -e 'any(.status == 201)' >/dev/null && return 0
    sleep 0.25
  done
  falhar "o pedido não foi registrado depois de $tentativa consultas"
}

# Houve tentativa e nenhuma passou. O site tenta de novo sozinho, então uma pode ainda estar no ar.
esperar_recusa() {
  local tentativas
  for _ in $(seq 40); do
    tentativas=$(registros_de_pedido | jq -c 'map({status, error})')
    jq -e 'all(.status == null)' <<<"$tentativas" >/dev/null || break
    jq -e 'length > 0 and all(.error != null)' <<<"$tentativas" >/dev/null && return 0
    sleep 0.25
  done
  falhar "o registro devia ter sido tentado e recusado: $tentativas"
}

entrar_no_painel() {
  abrir /painel
  esperar_texto "Painel da loja"
  # Pela entrada padrão: a senha não aparece na lista de processos nem em mensagem de erro.
  printf '[["find","label","Senha","fill","%s","--exact"]]' "$SENHA" |
    navegador batch --bail >/dev/null 2>&1 || falhar "não foi possível digitar a senha"
  clicar button Entrar
  esperar_texto "Resumo"
}

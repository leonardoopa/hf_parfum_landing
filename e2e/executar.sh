#!/usr/bin/env bash
# Roda os fluxos do site contra o contêiner de produção, no celular e no computador.
# Uso: e2e/executar.sh [imagem]
# Sem imagem, constrói uma do último commit. E2E_FALHAS escolhe a pasta das evidências.
# E2E_TELA=celular ou E2E_TELA=computador roda só uma tela: dá para rodar as duas ao mesmo tempo.
set -euo pipefail

aqui=$(cd "$(dirname "$0")" && pwd)
# shellcheck source=conteiner.sh
source "$aqui/conteiner.sh"

falhas=${E2E_FALHAS:-${TMPDIR:-/tmp}/hf-e2e-falhas-$$}
registro=$(mktemp)
opcoes=${AGENT_BROWSER_ARGS:-}
sessao=""
total=0
passaram=0

fechar_navegador() {
  [ -z "$sessao" ] || agent-browser --session "$sessao" close >/dev/null 2>&1 || true
  sessao=""
}

encerrar() {
  local codigo=$?
  # Se o contêiner nem subiu, o registro dele é a única pista.
  [ "$codigo" -eq 0 ] || [ "$total" -gt 0 ] || docker logs "$conteiner" >&2 || true
  fechar_navegador
  derrubar_conteiner
  rm -f "$registro"
}
trap encerrar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

guardar_evidencias() { # nome
  local pasta="$falhas/$1"
  mkdir -p "$pasta"
  cp "$registro" "$pasta/fluxo.txt"
  agent-browser --session "$sessao" screenshot "$pasta/tela.png" >/dev/null 2>&1 || true
  agent-browser --session "$sessao" errors >"$pasta/erros-da-pagina.txt" 2>&1 || true
  agent-browser --session "$sessao" console >"$pasta/console.txt" 2>&1 || true
  docker logs "$conteiner" >"$pasta/servidor.txt" 2>&1 || true
}

# Sem mouse ligado, o Chrome do Linux diz que não há cursor, e o site segue o caminho do toque.
# Vale para a sessão inteira: com outras opções, o navegador reabre e a evidência se perde.
escolher_navegador() { # tela
  export AGENT_BROWSER_ARGS=$opcoes
  [ "$1" = computador ] || return 0
  local mouse="primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"
  AGENT_BROWSER_ARGS=$(printf '%s\n' ${opcoes:+"$opcoes"} "--blink-settings=$mouse")
}

rodar_fluxo() { # arquivo tela largura
  local nome
  nome=$(basename "$1" .sh)
  sessao="e2e-$$-${nome%%-*}-$2"
  total=$((total + 1))
  escolher_navegador "$2"
  if AGENT_BROWSER_SESSION=$sessao BASE=$base TELA=$2 HF_E2E_SENHA=$senha \
    HF_E2E_WHATSAPP=$numero bash "$1" >"$registro" 2>&1; then
    passaram=$((passaram + 1))
    printf 'passou  %-9s %s\n' "$3" "$nome"
  else
    printf 'FALHOU  %-9s %s: %s\n' "$3" "$nome" "$(grep -m1 '^falhou:' "$registro" || tail -n1 "$registro")"
    guardar_evidencias "$nome-$3"
  fi
  fechar_navegador
}

escolher_imagem "${1:-}"
subir_conteiner

telas=${E2E_TELA:-celular computador}
for fluxo in "$aqui"/fluxos/*.sh; do
  for tela in $telas; do
    [ "$tela" = celular ] && largura=390x844 || largura=1440x900
    rodar_fluxo "$fluxo" "$tela" "$largura"
  done
done

echo "$passaram de $total"
if [ "$passaram" -ne "$total" ]; then
  echo "Evidências em $falhas"
  exit 1
fi

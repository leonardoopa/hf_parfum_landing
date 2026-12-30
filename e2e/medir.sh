#!/usr/bin/env bash
# Mede a velocidade da página pública e roda o axe (WCAG 2.2 AA) nas telas, contra o contêiner
# de produção. Fora da CI: em máquina compartilhada os números variam.
# Uso: e2e/medir.sh [imagem]
set -euo pipefail

aqui=$(cd "$(dirname "$0")" && pwd)
AXE_VERSAO=4.14.1
# shellcheck source=conteiner.sh
source "$aqui/conteiner.sh"

export AGENT_BROWSER_SESSION="e2e-$$-axe"
medicao="e2e-$$-rede"
ferramentas=$(mktemp -d)

encerrar() {
  agent-browser --session "$AGENT_BROWSER_SESSION" close >/dev/null 2>&1 || true
  agent-browser --session "$medicao" close >/dev/null 2>&1 || true
  derrubar_conteiner
  rm -rf "$ferramentas"
}
trap encerrar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# O axe vem do npm, na versão fixada, e entra na página pelo protocolo de depuração:
# a política de segurança do site continua ligada.
baixar_axe() {
  (cd "$ferramentas" && npm pack --silent "axe-core@$AXE_VERSAO" >/dev/null)
  tar -xzf "$ferramentas/axe-core-$AXE_VERSAO.tgz" -C "$ferramentas" package/axe.min.js
}

auditar() { # nome_da_tela
  local achados
  esperar "a tela $1 não carregou" \
    "document.querySelector('h1') && !document.querySelector('.carregando, .abrindo')"
  navegador wait 1500 >/dev/null
  navegador eval --stdin <"$ferramentas/package/axe.min.js" >/dev/null
  achados=$(navegador eval --json "axe.run(document, { runOnly: { type: 'tag',
      values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
    .then((r) => r.violations.map((v) => ({ regra: v.id, gravidade: v.impact,
      elementos: v.nodes.length, exemplo: v.nodes[0].target.join(' ') })))" |
    jq -ce '.data.result | if type == "array" then . else error("sem resultado") end') ||
    falhar "o axe não devolveu resultado em $1"
  if [ "$(jq length <<<"$achados")" -eq 0 ]; then
    echo "passou  axe em $1: nenhuma violação"
  else
    echo "FALHOU  axe em $1:"
    jq -r '.[] | "  \(.regra) (\(.gravidade)), \(.elementos) elemento(s), ex.: \(.exemplo)"' \
      <<<"$achados"
    reprovadas=$((reprovadas + 1))
  fi
}

medir_velocidade() {
  agent-browser --session "$medicao" open about:blank >/dev/null
  node "$aqui/medir-pagina.mjs" "$(agent-browser --session "$medicao" get cdp-url)" "$base/"
  local resultado=$?
  agent-browser --session "$medicao" close >/dev/null
  return "$resultado"
}

# Um pedido e uma venda, para as telas do painel não serem auditadas vazias.
criar_pedido() {
  curl --silent --show-error --fail --output /dev/null "$base/api/pedidos" \
    --header "Content-Type: application/json" --data '{"id":"'"$(uuidgen)"'",
    "codigo":"AXE2","total":22970,"itens":[{"codigo":"HF05","ml":100,"qtd":1},
    {"codigo":"HF22","ml":30,"qtd":2}]}'
}

criar_venda() {
  api POST /api/painel/vendas "{\"chave\":\"$(uuidgen)\",\"canal\":\"feira\",\"tipo\":\"varejo\",
    \"valor\":12990,\"data\":\"$(TZ=America/Sao_Paulo date +%F)\",\"observacao\":\"\",
    \"itens\":[{\"codigo\":\"HF05\",\"ml\":100,\"qtd\":1}]}" 201
}

escolher_imagem "${1:-}"
subir_conteiner
baixar_axe
export BASE=$base TELA=celular HF_E2E_SENHA=$senha HF_E2E_WHATSAPP=$numero
# shellcheck source=comum.sh
source "$aqui/comum.sh"

reprovadas=0
echo "Velocidade em 390x844, 4G simulado (1,6 Mb/s, 150 ms, CPU 4x):"
medir_velocidade || reprovadas=$((reprovadas + 1))

criar_pedido
abrir_navegador
abrir /
auditar "/"
abrir_escolha HF05 "Sauvage Dior"
auditar "/, escolha de tamanho"
abrir /atacado
auditar "/atacado"
abrir /painel
auditar "/painel, entrada"
entrar_no_painel
criar_venda
for tela in "" /pedidos /vendas /perfumes /ajustes; do
  abrir "/painel$tela"
  auditar "/painel$tela"
done

[ "$reprovadas" -eq 0 ] || exit 1

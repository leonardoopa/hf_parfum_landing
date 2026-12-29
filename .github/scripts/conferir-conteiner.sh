#!/usr/bin/env bash
# Sobe a imagem em modo de produção, com valores gerados na hora, e confere o que ela entrega.
# Uso: conferir-conteiner.sh <imagem> [porta]
set -euo pipefail

imagem=$1
porta=${2:-8000}
base="http://localhost:$porta"
nome="hf-conferencia-$$"
respostas=$(mktemp -d)

encerrar() {
  codigo=$?
  [ "$codigo" -eq 0 ] || docker logs "$nome" || true
  docker rm --force --volumes "$nome" >/dev/null 2>&1 || true
  rm -rf "$respostas"
}
trap encerrar EXIT

# O número começa com 00: tem o formato exigido e não é de ninguém.
docker run --detach --name "$nome" --publish "127.0.0.1:$porta:8000" \
  --env HF_CHAVE="$(openssl rand -hex 32)" \
  --env HF_WHATSAPP="00$(date +%s)" \
  --env HF_URL_PUBLICA="$base" \
  "$imagem" >/dev/null

curl --silent --fail --output /dev/null --max-time 5 \
  --retry 30 --retry-delay 1 --retry-all-errors "$base/saude"

for caminho in / /atacado /api/catalogo; do
  cabecalhos="$respostas/cabecalhos"
  curl --silent --show-error --fail --max-time 10 --header "Accept-Encoding: gzip" \
    --dump-header "$cabecalhos" --output /dev/null "$base$caminho"
  for esperado in \
    "content-encoding: gzip" \
    "content-security-policy: default-src 'self'" \
    "x-content-type-options: nosniff" \
    "referrer-policy: strict-origin-when-cross-origin"; do
    if ! grep -qi "^$esperado" "$cabecalhos"; then
      echo "$caminho: faltou '$esperado'" >&2
      exit 1
    fi
  done
  echo "$caminho: certo"
done

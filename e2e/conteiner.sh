#!/usr/bin/env bash
# Sobe a imagem em modo de produção, com volume novo e uma conta criada na hora.
# Para ser lido com `source` por executar.sh e medir.sh.

RAIZ=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
conteiner="hf-e2e-$$"

# Sem argumento, a imagem é construída do que está commitado, não da pasta de trabalho.
escolher_imagem() {
  imagem=${1:-}
  [ -z "$imagem" ] || return 0
  imagem="hf-parfum:e2e"
  exportacao=$(mktemp -d)
  git -C "$RAIZ" archive HEAD | tar -x -C "$exportacao"
  echo "Construindo $imagem a partir do último commit."
  docker build --quiet --tag "$imagem" "$exportacao" >/dev/null
  rm -rf "$exportacao"
}

ocupada() {
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null || (exec 3<>"/dev/tcp/::1/$1") 2>/dev/null
}

porta_livre() {
  local porta
  for _ in $(seq 50); do
    porta=$((8100 + RANDOM % 100))
    ocupada "$porta" || { echo "$porta"; return 0; }
  done
  echo "Nenhuma porta livre entre 8100 e 8199." >&2
  return 1
}

# Define `base`, `numero` e `senha`. A senha só existe na memória destes processos.
subir_conteiner() {
  local porta
  porta=$(porta_livre)
  base="http://localhost:$porta"
  # O número começa com 00: tem o formato exigido e não é de ninguém.
  numero="00$(date +%s)"
  senha=$(openssl rand -hex 16)
  HF_CHAVE=$(openssl rand -hex 32) docker run --detach --name "$conteiner" \
    --publish "127.0.0.1:$porta:8000" --env HF_CHAVE --env HF_WHATSAPP="$numero" \
    --env HF_URL_PUBLICA="$base" "$imagem" >/dev/null
  curl --silent --fail --output /dev/null --max-time 5 \
    --retry 30 --retry-delay 1 --retry-all-errors "$base/saude"
  printf '%s\n' "$senha" |
    docker exec --interactive "$conteiner" python -m hf conta --senha-stdin >/dev/null
}

derrubar_conteiner() {
  docker rm --force --volumes "$conteiner" >/dev/null 2>&1 || true
  [ -z "${exportacao:-}" ] || rm -rf "$exportacao"
}

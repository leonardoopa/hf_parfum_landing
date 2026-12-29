#!/usr/bin/env bash
# Publica a imagem já conferida. O `latest` só anda se o commit ainda for o último da main,
# para refazer uma entrega antiga não voltar o site no tempo.
# Uso: publicar-imagem.sh <imagem:sha>. Precisa de GH_TOKEN, GITHUB_REPOSITORY e GITHUB_SHA.
set -euo pipefail

imagem=$1

docker push "$imagem"

ultimo=$(gh api "repos/$GITHUB_REPOSITORY/git/ref/heads/main" --jq .object.sha)
if [ "$ultimo" != "$GITHUB_SHA" ]; then
  echo "A main já está em $ultimo: o latest fica como está."
  exit 0
fi

latest="${imagem%:*}:latest"
docker tag "$imagem" "$latest"
docker push "$latest"

# HF Parfum

Site de pedidos pelo WhatsApp e painel de vendas da HF Parfum. Em produção é um só contêiner:
o FastAPI entrega a API e o site compilado. Banco, fotos enviadas e cópias ficam no volume `/dados`.

## Subir

Precisa de Docker com Compose.

```sh
cp .env.example .env
openssl rand -hex 32      # cole o resultado em HF_CHAVE, no .env
docker compose up -d --build
```

O site abre em http://localhost:8080 e o painel em http://localhost:8080/painel.
A porta só atende a própria máquina.

Para publicar, o site precisa de HTTPS, com um proxy reverso na mesma máquina apontando para
`127.0.0.1:8080`.
Coloque o endereço público em `HF_URL_PUBLICA`: o painel só aceita mudanças vindas dele.

### Atrás de um proxy reverso

Defina `HF_PROXIES_CONFIAVEIS` com o endereço ou a rede do proxy, e faça o proxy enviar
`X-Forwarded-For`. Sem isso, todos os visitantes parecem ter o mesmo endereço: os limites valem
para todos juntos, e qualquer um consegue trancar o dono para fora do painel errando a senha.
Liste só o que é mesmo o proxy, porque quem está nessa lista pode dizer qual é o endereço do
visitante.

Com o proxy na mesma máquina, o site o enxerga pelo endereço de saída da rede do Docker.
Para ver qual é:

```sh
docker inspect "$(docker compose ps -q site)" -f '{{range .NetworkSettings.Networks}}{{.Gateway}}{{end}}'
```

## Criar a conta ou trocar a senha

```sh
docker compose exec site python -m hf conta
```

A senha tem no mínimo 10 caracteres. Trocar a senha encerra as sessões abertas.

## Copiar

O servidor faz uma cópia do banco por dia, em `/dados/copias`, e guarda as últimas 30.
Para copiar agora:

```sh
docker compose exec site python -m hf copia
```

As cópias ficam no mesmo disco do banco. Antes de publicar, leve-as também para fora do servidor:

```sh
docker compose cp site:/dados/copias ./copias
```

O comando `copia` só copia o banco. As fotos enviadas pelo painel ficam em outra pasta: leve-a junto.

```sh
docker compose cp site:/dados/fotos ./fotos
```

As cópias automáticas só funcionam com banco SQLite.

## Restaurar

**Pare o servidor antes de restaurar.** Com ele no ar, o banco pode ficar estragado.

```sh
docker compose stop site
docker compose run --rm site ls /dados/copias
docker compose run --rm site python -m hf restaurar /dados/copias/hf-AAAAMMDD-HHMMSS.db
docker compose start site
```

O arquivo é conferido antes. O banco que estava em uso fica em `/dados`, com o nome
`antes-da-restauracao-AAAAMMDD-HHMMSS.db`. As datas nos nomes estão em UTC.

## Variáveis

| Variável | Para que serve | Padrão |
|---|---|---|
| `HF_WHATSAPP` | Número que recebe os pedidos. Obrigatória em produção | vazio |
| `HF_CHAVE` | Chave das sessões do painel, 32 letras ou mais. Obrigatória em produção | vazio |
| `HF_URL_PUBLICA` | Endereço completo do site. Obrigatória em produção, com https fora de localhost | `http://localhost:8000` |
| `HF_PROXIES_CONFIAVEIS` | Proxy reverso em que o site confia. Obrigatória quando há proxy | vazio |
| `HF_ORIGINAIS` | Mostra as fotos dos perfumes originais | `true` |
| `HF_PRODUCAO` | Modo de produção | `true` na imagem, `false` fora dela |
| `HF_DADOS` | Pasta das fotos e das cópias | `/dados` na imagem, `dados` fora dela |
| `HF_BANCO` | Endereço do banco | `sqlite:////dados/hf.db` na imagem |
| `HF_FRONTEND` | Pasta do site compilado | `/app/frontend` na imagem |

## Organização do código

O backend e o site seguem o mesmo MVC, com os mesmos nomes de pasta:

| Pasta | O que guarda | O que não conhece |
| --- | --- | --- |
| `modelo` | As regras da loja e os dados: preços, pedidos, vendas, banco, chamadas à API | HTTP no backend, React no site, e as outras duas camadas |
| `visao` | O que aparece: no backend, o formato das respostas e o HTML das páginas; no site, os componentes e o CSS | Banco e API |
| `controle` | O que liga as duas: no backend, as rotas; no site, o estado das telas e o que cada botão faz | No site, os componentes |

- `backend/hf`: dentro de `modelo`, o `dominio` tem as regras puras, os `servicos` têm os casos de uso
  e os `dados` falam com o banco e o disco. `montagem.py` é o único lugar que junta as peças.
- `frontend/src`: `site` é a página pública e `painel` é a área do dono, cada um com as três pastas.
  `modelo`, `visao` e `controle` na raiz são o que os dois usam. O site não importa nada do painel, nem o painel do site.

Quem quebra essas regras é barrado: no backend por `tests/test_arquitetura.py`, no site pelo ESLint
(`frontend/eslint.config.js`).

## Desenvolver

Só precisa de Docker. O código entra por volume: salvar um arquivo recarrega o servidor ou a página.

```sh
docker compose -f compose.dev.yaml up
```

O site abre em http://localhost:5173 e o painel em http://localhost:5173/painel. O banco fica em um
volume próprio, separado do de produção. Para criar a conta do painel, com o ambiente no ar:

```sh
docker compose -f compose.dev.yaml exec api uv run python -m hf conta
```

Testes:

```sh
docker compose -f compose.dev.yaml run --rm --no-deps api uv run pytest
docker compose -f compose.dev.yaml run --rm --no-deps site npm test
```

## Fluxos completos e medição

Os dois sobem o contêiner em modo de produção, com volume novo e uma conta de senha gerada na
hora, e derrubam tudo no fim. Sem argumento, constroem a imagem do **último commit**, e não da
pasta de trabalho. Para usar uma imagem pronta, passe o nome dela.

Precisam do Docker, do `jq` e do [agent-browser](https://github.com/vercel-labs/agent-browser),
na versão que está em `.github/workflows/ci.yml`:

```sh
npm install --global agent-browser@0.45.1
agent-browser install
```

```sh
e2e/executar.sh [imagem]   # os fluxos do spec, em 390x844 e 1440x900
e2e/medir.sh [imagem]      # velocidade em 4G simulado e axe (WCAG 2.2 AA); precisa do Node 24
```

`executar.sh` imprime uma linha por fluxo. Quando um falha, a captura da tela, os erros da página
e o registro do servidor ficam na pasta que ele indica (`E2E_FALHAS` escolhe outra). O link do
WhatsApp é só lido: o navegador nunca o abre.

`medir.sh` reprova se o maior conteúdo passar de 2,5 s, os saltos de layout de 0,1, o JavaScript
público fora da cena 3D de 200 KB, ou se o axe achar alguma violação. Não roda na CI, porque em
máquina compartilhada os números variam.

## Ganchos

Os ganchos conferem os arquivos antes de cada commit e a mensagem no padrão
[Conventional Commits](https://www.conventionalcommits.org/pt-br/). Ruff, mypy, ESLint, Prettier e
`tsc` rodam no Docker, que precisa estar aberto. O pre-commit é chamado pelo Git, fora do Docker,
então só ele precisa do [uv](https://docs.astral.sh/uv/) na máquina. Instale uma vez; vale para
todas as cópias de trabalho do repositório:

```sh
uvx pre-commit install --install-hooks --allow-missing-config
```

Os ganchos de ESLint, Prettier e `tsc` olham o frontend inteiro, inclusive arquivos fora do Git.

Para conferir tudo de uma vez:

```sh
uvx pre-commit run --all-files
```

O pre-commit guarda e devolve o que está fora do commit: não faça commit enquanto outra pessoa ou
programa edita a mesma pasta.

## CI e entrega

- Envio para a `staging` e pedido de mesclagem para a `staging` ou a `main` rodam os testes, os
  ganchos, a conferência do contêiner e os fluxos completos (`.github/workflows/ci.yml`).
- Envio para a `main` roda o mesmo e publica a imagem em
  `ghcr.io/leonardoopa/hf_parfum_landing` (`.github/workflows/entrega.yml`). A imagem conferida é
  a publicada, com o SHA completo do commit. A etiqueta `latest` só anda se o commit ainda for o
  último da `main`.

A entrega termina na imagem publicada. Ainda não há servidor, então nada é posto no ar sozinho.

Para conferir o contêiner na própria máquina, como a CI faz:

```sh
docker build -t hf-parfum:ci .
.github/scripts/conferir-conteiner.sh hf-parfum:ci 8150
```

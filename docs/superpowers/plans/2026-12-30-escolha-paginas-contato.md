# Escolha, páginas e contato: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** tocar em um perfume abre a escolha de tamanho; o catálogo tem páginas; a loja fica a um toque em todo o site.

**Architecture:** só o site público muda, em React com CSS próprio, mais dois textos do servidor. As tarefas 2 e 3 rodam em paralelo e não dividem arquivos.

**Tech Stack:** React, TypeScript, Vite, Vitest com Testing Library; FastAPI; tudo por Docker.

**Spec:** `docs/superpowers/specs/2026-12-30-escolha-paginas-contato-design.md`

## Global Constraints

- Celular primeiro: 390x844 e 360x640 antes de 1440x900. Alvo de toque mínimo de 44 px (`--alvo`).
- Cores, letra e forma de `DESIGN.md`: só as variáveis de `estilo/tokens.css`, cantos retos, linhas de 1 px, curva `--e`. Exceção: o balão é redondo, a pedido do cliente.
- Nenhum valor de atacado aparece. O preço de varejo aparece no cartão, na escolha e na abertura.
- A palavra "original" não aparece no site público.
- Texto em português simples, frases curtas, sem travessão. Código, nomes e comentários em português, como os vizinhos; comentário só para o que o código não diz.
- Movimento respeita `prefers-reduced-motion`. Efeito de cursor só em `(hover: hover) and (pointer: fine)`.
- Teste antes do código. Comandos por Docker: `docker compose -f compose.dev.yaml run --rm --no-deps -T site npx vitest run <arquivo>`.
- Quem implementa não faz commit: os ganchos do Git escondem arquivos que outra tarefa está editando. O coordenador faz os commits.

## Review Focus

- Perfume com um tamanho esgotado, ou com os dois: a escolha abre, explica e não deixa pôr o esgotado.
- `?pagina=99`, `?pagina=abc` e filtro que diminui a lista: mostra uma página que existe, nunca lista vazia.
- Voltar do navegador entre páginas do catálogo, e ida ao Atacado e volta.
- Tocar duas vezes em "Pôr na sacola": entra uma vez só.
- Tela de 360x640: folha, páginas e balões cabem, sem rolagem lateral e sem cobrir botão.

---

### Task 1: Preço de 100 mL (coordenador)

**Files:** `backend/hf/dominio/catalogo.py:12`, `frontend/index.html`, `frontend/src/testes/catalogo.ts`, testes que citam 12000 ou R$ 120.

- [ ] `PRECOS_INICIAIS: Precos = {100: 13000, 30: 5000}`; casca com `R$ 130`; testes ajustados; suíte passa.

### Task 2: Escolha de tamanho e páginas

**Files:**
- Create: `frontend/src/dominio/paginas.ts` (+ teste), `frontend/src/site/catalogo/{usarPagina.ts,Paginas.tsx,Paginas.css,EscolhaDeTamanho.tsx,EscolhaDeTamanho.css}`, `frontend/src/site/sacola/{AvisoDaSacola.tsx,AvisoDaSacola.css}`
- Modify: `frontend/src/site/catalogo/{Catalogo,Cartao,Palco}.{tsx,css}`, `frontend/src/site/sacola/{Sacola.tsx,loja.ts}`, `frontend/src/ui/Quantidade.tsx`
- Test: `frontend/src/site/catalogo/Catalogo.test.tsx`, `frontend/src/site/catalogo/EscolhaDeTamanho.test.tsx`, `frontend/src/site/sacola/Sacola.test.tsx`

**Interfaces (Produces):**
- `paginar<T>(itens: T[], pagina: number, porPagina = 12): { visiveis: T[]; pagina: number; total: number }`; `pagina` sai entre 1 e `total`; lista vazia dá `total` 1.
- `usePagina(): { pagina: number; irPara(pagina: number): void; voltarAoInicio(): void }`. Lê `?pagina=`; valor inválido vale 1. `irPara` usa `pushState` (página 1 tira o parâmetro); `voltarAoInicio` usa `replaceState`. Escuta `popstate`.
- `Paginas({ pagina, total, aoMudar })`: `nav` "Páginas do catálogo" com links reais (`href="/?pagina=2"`), Anterior, números, Próxima, `aria-current="page"` no atual. Some com `total` 1. Links com tecla modificadora ficam com o navegador.
- `EscolhaDeTamanho({ perfume, aoFechar }: { perfume: Perfume | null; aoFechar: () => void })`: `<dialog>` nativo com `showModal`.
- `useSacola()` ganha `posto: Item | null` (o último posto pela escolha, com a quantidade posta), `por(codigo, ml, qtd)` e `esquecerPosto()`.
- `Quantidade` ganha `minimo?: number` (padrão 0): os botões e o campo vazio param nele.

**Comportamento:**
- [ ] Cartão inteiro clicável com um só botão, no título: nome acessível "HF05, inspirado em Sauvage Dior. Escolher tamanho". O `::after` do botão cobre o cartão. Conteúdo: palco, HF05, "Inspirado em" + nome, notas, os dois tamanhos com preço (ou "Esgotado") e a frase visível "Escolher tamanho". Sem alvo dentro de alvo. Contorno dourado quando há unidade na sacola, com a quantidade escrita ("2 na sacola").
- [ ] `Palco` deixa de ser botão: a névoa revela a foto só com o cursor sobre o cartão ou foco visível no botão. Legenda ao revelar: "Inspirado em Sauvage Dior". Em toque não há revelação no cartão.
- [ ] Diálogo, no celular: folha presa embaixo, largura toda, até `92dvh`, sobe em 0,45 s com `--e`, conteúdo rola e o rodapé com o botão fica preso, com `env(safe-area-inset-bottom)`. No computador: centralizado, até 920 px, frasco à esquerda ocupando a altura toda e escolha à direita. Fundo e animação iguais aos de `Sacola.css`.
- [ ] No diálogo: frasco HF grande e, ao lado, menor, a foto do perfume famoso com a legenda "Inspirado em Sauvage Dior" (sem foto, só o frasco HF). `h2` com o código em dourado e o nome; notas; `fieldset` "Tamanho" com dois `radio` grandes, preço à vista, 100 mL marcado de início, ou o que não estiver esgotado; `Quantidade` com mínimo 1; botão "Pôr na sacola, R$ 260" com o total. Esgotado aparece desabilitado e escrito. Com os dois esgotados o botão vira "Esgotado", desabilitado.
- [ ] Pôr na sacola fecha o diálogo, devolve o foco ao cartão e mostra o aviso abaixo do botão Sacola: "HF05 de 100 mL na sacola." (com mais de uma: "2 unidades de HF05, 100 mL, na sacola.") e "Ver sacola", que abre a sacola. O aviso é `role="status"`, some em 6 s, e não some com cursor ou foco nele. Limite de `LIMITE_POR_ITEM` respeitado: no limite, o diálogo diz e o botão desabilita.
- [ ] Mudar de página leva a rolagem ao começo da lista, na hora, e o foco à lista (`tabIndex={-1}`, `aria-label` "Perfumes, página 2 de 5"). Voltar do navegador muda a página sem mexer no foco. Buscar ou filtrar chama `voltarAoInicio`.
- [ ] Dica: cursor, "Passe o cursor para ver em qual perfume ele foi inspirado."; toque, "Toque no perfume para escolher o tamanho."

**Testes que provam:** página 1 tem 12 cartões e a 5 tem 4; `?pagina=99` mostra a última; buscar na página 3 volta à 1; Voltar do navegador; abrir, trocar para 30 mL, 2 unidades, pôr: a sacola tem o item e o aviso diz; toque duplo põe uma vez; esgotado; limite; fechar com Esc não põe nada; "original" não aparece.

### Task 3: Contato, revendedor e empresa

**Files:**
- Create: `frontend/src/dominio/contato.ts` (+ teste), `frontend/src/site/{Baloes.tsx,Baloes.css}`, `frontend/src/ui/Icones.tsx`
- Modify: `frontend/src/dominio/mensagem.ts`, `frontend/src/site/{App,Rodape}.tsx`, `Rodape.css`, `frontend/src/site/secoes/{ALoja,ChamadaAtacado,Duvidas}.tsx` e `.css`, `frontend/src/site/atacado/Atacado.{tsx,css}`, `frontend/src/site/abertura/{Abertura.tsx,abertura.css}`, `frontend/index.html`, `backend/hf/api/pagina.py`
- Test: `frontend/src/site/secoes/Secoes.test.tsx`, `frontend/src/site/Baloes.test.tsx`, `frontend/src/site/{abertura/Abertura,atacado/Atacado,casca}.test.tsx`, `backend/tests/test_pagina.py`

**Interfaces (Produces):**
- `contato.ts`: `INSTAGRAM = { usuario: "@hfparfum_1", link: "https://www.instagram.com/hfparfum_1/" }`, `CLIENTES_ATENDIDOS = "+50 mil clientes atendidos"`, `telefone(numero: string): string` ("5581999030349" vira "(81) 99903-0349"; formato desconhecido vira "+" e os dígitos).
- `mensagem.ts`: `MENSAGEM_DE_DUVIDA = "Oi, HF! Vim pelo site e quero tirar uma dúvida."`, `MENSAGEM_DE_REVENDA = "Oi, HF! Vim pelo site e quero ser um revendedor."`.
- `Icones.tsx`: `IconeWhatsapp`, `IconeInstagram`, SVG `viewBox="0 0 24 24"`, `aria-hidden`.

**Comportamento:**
- [ ] `Baloes`: `nav` "Falar com a loja", fixo, dois links que abrem outra aba, com nome acessível. WhatsApp dourado cheio com desenho escuro; Instagram em `--s1` com borda e desenho dourados. Redondos, com o canto de baixo do lado da borda da tela reto, como balão de conversa. 52 px no celular, lado a lado, embaixo à direita, 16 px das bordas mais `env(safe-area-inset-bottom)`. No computador, 56 px, um sobre o outro. No atacado com a barra presa (até 1000 px), à esquerda e acima dela (a barra mede 113 px, ou 165 px com `.envio`); a mensagem vira a de revenda. Ficam abaixo da sacola e do cabeçalho.
- [ ] "Pausar" da abertura: no computador, ao lado de "Ver os perfumes"; em pé, no alto à direita, abaixo do cabeçalho.
- [ ] Abertura ganha a linha "+50 mil clientes atendidos." depois dos preços, igual em `index.html`, para a casca não pular.
- [ ] `ChamadaAtacado`: `h2` "Seja um revendedor." no maior tamanho que a moldura aceita; "A partir de 10 unidades, temos um preço agressivo para você."; em destaque, "A melhor margem de lucro do mercado."; botão "Quero revender" para `/atacado`.
- [ ] `Atacado`: `h1` "Seja um revendedor."; "A partir de 10 unidades, temos um preço agressivo para você, com a melhor margem de lucro do mercado." e "Misture perfumes e tamanhos: a loja informa o valor por unidade no WhatsApp." No celular a lista continua começando na primeira tela.
- [ ] `ALoja`, `id="a-loja"`: a frase grande com "+50 mil clientes atendidos"; abaixo, `dl` com filetes: Perfumes, "Inspirados nos importados, no frasco da HF, com 100 mL ou 30 mL."; Varejo e atacado, "De uma unidade para você a dezenas para revender."; Entrega, "Envio para todo o Brasil. Frete e prazo você combina no WhatsApp."; Eventos, "A HF Parfum esteve na Hairnor 2026."; e os contatos grandes, com desenho, número e usuário como links. Sem cartões iguais com ícone.
- [ ] `Rodape`: logo, contatos, links (Perfumes, Como funciona, Atacado, A loja, Dúvidas), envio para todo o Brasil, e "Perfumes inspirados. A HF Parfum não tem vínculo com as marcas citadas: nomes e fotos delas servem só como referência de cheiro." Espaço embaixo para os balões não cobrirem o fim. Fora da página de Cliente, as âncoras levam a `/#perfumes` e afins.
- [ ] `Duvidas`: a primeira vira "O que é um perfume inspirado?", com "É um perfume da HF com cheiro inspirado em um importado famoso. Não é o produto da marca citada: vem no frasco da HF, e a loja não tem vínculo com ela."; a do atacado vira "Como eu viro revendedor?".
- [ ] Título de `/atacado` no servidor: "Seja um revendedor HF Parfum, a partir de 10 unidades"; descrição com preço agressivo, sem valor.

**Testes que provam:** links dos balões por aba, com número do catálogo e mensagem certa; telefone formatado; nenhuma página do site diz "original" nem "20 mil"; atacado sem "R$"; casca igual à abertura montada.

### Task 4: Integração (coordenador)

- [ ] Fluxos `e2e/fluxos/{1,2,3,6}` seguem a escolha nova; fluxo novo `7-paginas-e-contato.sh`; todos em celular e computador.
- [ ] Capturas em 390x844, 360x640 e 1440x900 de cada tela mudada, sem rolagem lateral e sem botão coberto; axe sem violação.
- [ ] `PRODUCT.md`, `DESIGN.md` e `README.md` atualizados.
- [ ] Revisão final única, correções, envio da branch e PR para `staging`.

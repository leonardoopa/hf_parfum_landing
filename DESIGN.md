# Design da HF Parfum

Escuro, neutro e sério, com o dourado dos rótulos como único destaque. O frasco é a imagem da
marca: tudo em volta dele fica quieto. Público e tom estão em [PRODUCT.md](PRODUCT.md).

## Cores

Os valores moram em `frontend/src/estilo/tokens.css`. Use sempre a variável.

| Variável | Valor | Uso |
|---|---|---|
| `--bg` | `#141618` | Fundo da página |
| `--s1` | `#1b1e21` | Campos, barras e folhas |
| `--s2` | `#24282c` | Item sob o cursor ou ativo |
| `--ln` | `#353a3f` | Linhas que só separam |
| `--bd` | `#757b81` | Borda de campo e de botão |
| `--tx` | `#eceded` | Texto e a opção em que se está |
| `--t2` | `#a9aeb3` | Texto de apoio |
| `--br` | `#c2a56c` | Dourado |
| `--metal` | degradê de `--br` | Botão principal e balão do WhatsApp |

O dourado marca o que é da HF: código do perfume, preço, logo, item ativo e foco do teclado. Não
serve para texto corrido, fundo de área grande nem aviso de erro.

## Botões

- O principal é o metal da tampa do frasco, com texto escuro e um fio de luz na quina. O brilho passa
  quando o cursor chega. Há um por tela ou por quadro: é o próximo passo da compra.
- Os outros têm contorno fino e ficam dourados na borda com o cursor.
- Claro cheio é "onde estou": aba, filtro e página atual. Dourado é "o que fazer".
- Botão, aba, página, quantidade e busca são redondos (`--toque`), como os balões. Cartão, quadro,
  aviso e campo de formulário têm canto reto.
- Desenho só ao lado da palavra. Sozinho, apenas em fechar e na sacola do celular, com o nome para o
  leitor de tela.

## Letra

Hanken Grotesk, pesos 400, 500 e 600, com algarismos de mesma largura. Títulos em peso 400 e
espaço apertado; o tamanho faz a hierarquia, não o peso. "Parfum" manuscrito só existe no logo.

## Forma

- Cantos retos e linhas de 1 px no que se lê; redondo no que se toca. Sem sombra decorativa e sem
  cartão flutuante. Só os balões de WhatsApp e Instagram flutuam, a pedido do cliente.
- Largura máxima de 1520 px, com margem de 64 px no computador e 20 px no celular.
- Alvo de toque de 44 px no mínimo (`--alvo`).
- A moldura dourada fina sobre fundo quase preto repete o rótulo. Só a chamada do atacado usa.

## Frascos

- Rótulo preto é masculino e rótulo branco é feminino.
- Os cartões usam as fotos reais recortadas. A abertura usa um modelo 3D feito com as medidas da
  foto, sem a tampa, para borrifar.
- O perfume famoso aparece ao passar o cursor no cartão e na escolha de tamanho, sempre com
  "Inspirado em" e o nome escrito. O site nunca diz "original".

## Celular primeiro

- Desenhe em 390x844 e confira em 360x640 antes do computador.
- A escolha de tamanho é uma folha que sobe de baixo no celular e um diálogo central no computador.
- Nada fixo atrapalha a compra. No celular os balões saem enquanto a pessoa desce pela lista de
  perfumes e voltam quando ela sobe ou passa do fim. No atacado do celular não há balões: a barra do
  pedido traz "Falar com a loja". Em tela maior eles ficam na margem, fora do conteúdo.
- O preço não se separa do "R$" no fim da linha.

## Movimento

- Curva única, `--e`. Movimento serve para mostrar o produto ou explicar uma mudança.
- O spray da abertura repete a cada 3,6 s e tem botão de pausa. A névoa abre o catálogo.
- "Como funciona" acompanha a rolagem. Em tela baixa e com movimento reduzido, vira conteúdo comum.
- A página de atacado e o painel não têm animação de entrada.

## Texto

Frases curtas, em português do dia a dia. Botão diz o que acontece: "Enviar pelo WhatsApp",
"Confirmar venda". Erro diz o que houve e o que fazer. Preço de varejo aparece na página de
Cliente; na de Atacado, só o de atacado.

A mensagem do WhatsApp agrupa por tamanho, com o preço no título do grupo, total em negrito, uma
pergunta para a loja responder e o código do pedido na última linha.

## Painel

Mesmas cores e letra, mais denso e pensado primeiro para o celular: navegação embaixo no celular e
ao lado no computador. O total vendido é o maior elemento do resumo. Gráfico é barra com o valor
escrito, nunca só a cor.

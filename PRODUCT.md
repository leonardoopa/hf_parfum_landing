# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

FastAPI (Python) no backend e React no frontend. Escolha do cliente. Hospedagem ainda não definida.

## Users

- **Cliente de varejo:** conhece perfumes importados pelo nome, quer aquele cheiro pagando menos. Chega pelo Instagram, no celular.
- **Revendedor:** compra a partir de 10 unidades para revender. Quer saber o que gira e receber a tabela de atacado.
- **Dono da HF Parfum:** acompanha pedidos e vendas em um painel com senha, principalmente pelo celular.

A maioria usa o celular. Toda tela é desenhada e testada primeiro nele.

## Product Purpose

Vender mais pelo WhatsApp, no varejo e no atacado. O visitante chega à conversa com o pedido pronto, em vez de perguntar o que a loja tem.

Sucesso: mais pedidos enviados ao WhatsApp e mais vendas confirmadas no painel.

## Positioning

O cliente diz o perfume famoso que já conhece e a HF responde com o código dela: "Sauvage" é o HF05. São 52 códigos, todos no mesmo frasco e pelo mesmo preço.

## Operating Context

- A venda fecha no WhatsApp. O site não recebe pagamento.
- Cada pedido leva um código curto na mensagem, para o dono localizar no painel.
- O dono marca cada pedido como vendido ou não fechado, e confere o valor.
- Vendas feitas fora do site (Instagram, feira, WhatsApp direto) são lançadas pelo dono em "Nova venda". Ele se comprometeu com esse hábito.

## Capabilities and Constraints

- 52 perfumes: 29 masculinos (HF01 a HF16, HF41 a HF53) e 23 femininos (HF18 a HF40). Não existe HF17 no catálogo.
- Cada perfume tem código, referência e duas características olfativas.
- Varejo: 100 mL por R$ 130, 30 mL por R$ 50, desde 30/12/2026. Preço visível.
- Atacado: a partir de 10 unidades, 100 mL por R$ 59,90 cada, visível no site desde 30/12/2026. O valor do 30 mL fica a combinar no WhatsApp, até o dono informar.
- Fora do escopo: pagamento no site, login de cliente, cálculo de frete.
- As 10 unidades podem misturar perfumes e tamanhos. O preço de atacado fica no código, em `backend/hf/dominio/catalogo.py`; o de varejo, em Ajustes.
- WhatsApp que recebe os pedidos: +55 81 99903-0349.
- Em aberto: hospedagem e domínio.
- `hfparfum.com`, link da bio, venceu em 25/10/2026 e não resolve (verificado em 27/12/2026).

## Brand Commitments

- Nome: HF Parfum. Assinatura no logo: "Inspired by luxury".
- Logo: monograma HF manuscrito em círculo dourado, com "Parfum" embaixo, igual ao rótulo do frasco.
- Frasco real: retangular, vidro grosso, tampa cilíndrica dourada. Rótulo preto é masculino, rótulo branco é feminino. É o protagonista das imagens.
- Cores aprovadas em 29/12/2026: as do estudo escuro, com dourado em mais alguns lugares.
- O site não fala em "perfume original": são perfumes inspirados, e o nome famoso aparece como "Inspirado em Sauvage Dior". Pedido do cliente em 30/12/2026.
- A foto do perfume famoso aparece ao passar o cursor no cartão e na escolha de tamanho. As fotos vêm da internet, não do catálogo em PDF, e não têm licença de uso.
- Tocar no perfume abre a escolha de tamanho. O catálogo tem páginas de 12 perfumes. WhatsApp e Instagram ficam fixos na tela, em balões. Pedidos do cliente em 30/12/2026.
- O site público tem duas abas: Cliente, mais elaborada, e Atacado, direta.
- A abertura é o frasco HF borrifando em ciclo contínuo, e depois vem o catálogo.
- Referência de estrutura e de animação por scroll: https://landing-page-money-flow.vercel.app/
- Tom visual, decidido em 27/12/2026: escuro, neutro, simples e formal, com a Money Flow como base. Substitui o pedido anterior de cores fortes.

## Evidence on Hand

- Catálogo: `HF CATALOGO HF 2026.pdf`, 9 páginas, cada página é uma imagem única.
- "+50 mil clientes atendidos" e "a melhor margem de lucro do mercado": pedidos pelo cliente em 30/12/2026, sem comprovação. A bio do Instagram dizia "+20 mil" em 27/12/2026.
- Bio do Instagram: varejo e atacado, envio para o Brasil, revenda a partir de 10 unidades.
- Posts: participação na Hairnor 2026, entrega de 200 perfumes para um revendedor, vídeos de criadores mostrando os frascos de 30 e 100 mL.
- Promoção vista no Instagram: 20% de desconto ou 30 mL grátis na compra de 100 mL, até 31/12/2026.
- Fotos dos frascos de 100 mL, preto e branco, enviadas pelo cliente em 29/12/2026.
- Falta receber: CNPJ, endereço, horário, foto do frasco de 30 mL e autorização para usar imagem de clientes e criadores.
- Não há depoimento escrito, nota de avaliação nem dado de fixação. Não inventar.

## Product Principles

1. O nome que o cliente conhece leva ao código HF em um passo.
2. Todo caminho termina em um pedido pronto no WhatsApp.
3. O cliente recebe o frasco que viu.
4. O preço certo para cada pedido: o de varejo até 9 unidades, o de atacado a partir de 10. O que falta combinar é dito com todas as letras.
5. O painel só chama de venda o que o dono confirmou.

# HF Parfum: página de vendas e painel do dono

Data: 27/12/2026. Estado: **aprovado pelo cliente em 29/12/2026**, com as respostas e os ajustes daquele dia já incluídos.

Neste documento, **[cliente]** marca o que o cliente decidiu. **[proposta]** marca o que foi proposto a ele por mim, sem objeção até aqui. **[escolha técnica]** marca o que decidi sozinho para não travar a construção. Os itens marcados como [proposta] foram aceitos na aprovação.

## 1. Intenção

A HF Parfum vende perfumes inspirados em importados e de nicho, em frascos de 30 e 100 mL. O cliente chega pelo Instagram, quase sempre no celular, e pergunta no WhatsApp o que a loja tem.

O objetivo é **vender mais pelo WhatsApp, no varejo e no atacado [cliente]**. A página faz o cliente chegar à conversa com o pedido pronto. O painel permite ao dono ver tudo o que está vendendo, dentro e fora do site.

A ideia central: o cliente conhece "Sauvage", a HF chama de HF05. A página traduz o nome famoso no código da loja em um passo.

### Sucesso

- Aumentam os pedidos enviados ao WhatsApp e as vendas confirmadas no painel.
- O dono responde pelo painel: quanto vendi, o que mais sai, por qual canal.

### Não objetivos

Pagamento no site, login de cliente, cálculo de frete, controle de estoque por quantidade, vários usuários no painel, exportação de planilhas.

### O que faria o projeto falhar mesmo funcionando

- Preço de atacado aparecer em qualquer lugar público, inclusive nas respostas da API.
- Clique no WhatsApp aparecer como venda.
- Uma falha no servidor impedir o cliente de abrir o WhatsApp com o pedido.
- O frasco original aparecer como se fosse o produto vendido. O frasco à venda é sempre o da HF.
- Depoimento, nota ou promessa de fixação inventados.
- Visual colorido ou com cara de promoção. O cliente recusou esse caminho.

## 2. Restrições

- **Stack [cliente]:** Python com FastAPI, e React.
- **Preços de varejo [cliente]:** 100 mL por R$ 120, 30 mL por R$ 50, visíveis.
- **Preço de atacado [cliente]:** só no WhatsApp.
- **Imagens [cliente]:** o frasco HF representa o produto. O frasco do perfume original aparece ao passar o cursor. As fotos dos originais vêm da internet, pelo nome, e não do catálogo.
- **Número do WhatsApp [cliente]:** +55 81 99903-0349, ou `5581999030349` nos links. É configuração, e o servidor de produção não inicia sem ele.
- **Frascos [cliente]:** rótulo preto é masculino, rótulo branco é feminino. O logo do site copia o do rótulo, e o frasco da abertura é igual ao real.
- **Hospedagem e domínio:** em aberto. `hfparfum.com` venceu em 25/10/2026 e não resolve.
- **Idioma:** português do Brasil. Datas no fuso `America/Sao_Paulo`. Moeda em reais.
- **Teste do frontend [cliente]:** agent-browser, da Vercel.

## 3. Formas consideradas

| Forma | Ganho | Custo |
|---|---|---|
| Só a página | Hospedagem mais simples | Ninguém sabe quantos pedidos saíram nem o que puxa venda |
| Página e registro de pedidos | Mede o resultado | Preço e catálogo mudam só com nova publicação |
| **Página, registro e painel do dono** | O dono vê tudo e muda o catálogo sozinho | Mais trabalho, com login e segurança para manter |

O cliente escolheu a terceira, para "o dono ver tudo o que ele está vendendo". Eu tinha recomendado a segunda, pelo custo.

Para as vendas fora do site, as opções eram mostrar só pedidos do site ou lançar tudo. **O cliente escolheu lançar tudo [cliente]**, e afirmou que o dono vai manter esse hábito.

## 4. Visual

**Decisão [cliente]:** cores escuras e neutras, algo sério, simples e formal, com a [Money Flow](https://landing-page-money-flow.vercel.app/) como base, feito com `/impeccable bolder`. Em 27/12/2026 ele pediu três mudanças: abas Cliente e Atacado no cabeçalho, abertura com o frasco HF borrifando sem parar, e o perfume original ao passar o cursor no catálogo.

**Referência principal:** [assets/2026-12-27-hf-parfum-estudo-nevoa.html](assets/2026-12-27-hf-parfum-estudo-nevoa.html). Vale para cabeçalho, abertura, catálogo, página de atacado, cores, letras e textos. As fotos dos originais não estão junto do arquivo. A versão completa fica em `.impeccable/mocks/decision/nevoa.html`, fora do repositório.

**Referência da seção "Como funciona":** [assets/2026-12-27-hf-parfum-estudo.html](assets/2026-12-27-hf-parfum-estudo.html), o estudo anterior. O resto dele foi substituído.

O código dos dois estudos é descartável, com uma exceção: a cena 3D do frasco e da névoa pode ser reaproveitada como ponto de partida.

| Elemento | Valor |
|---|---|
| Fundos | `#141618`, `#1b1e21`, `#24282c` |
| Linhas e bordas | `#353a3f`, `#757b81` |
| Textos | `#eceded`, `#a9aeb3` |
| Dourado | `#c2a56c`. No logo, nos rótulos, no foco, no item ativo, nos preços, nos códigos HF, nos filetes que abrem cada seção, na borda do cartão sob o cursor e no contador da sacola |
| Letra | Hanken Grotesk, pesos 400, 500 e 600, hospedada no próprio site |
| Forma | Cantos retos, linhas finas, botão principal claro |
| Movimento | `cubic-bezier(.16,1,.3,1)` |

Em 29/12/2026 o cliente aprovou as cores e pediu dourado em mais alguns lugares. O dourado marca o que é da HF: código, preço e assinatura. Ele não vira fundo de seção, nem cor de texto corrido, nem degradê em texto. O botão principal continua claro.

A força vem de escala, luz e névoa. A cor só entra pelos frascos originais, e só no momento em que aparecem. Textos em português simples, sem rótulo em caixa alta acima dos títulos.

## 5. O site público

Duas páginas, com o mesmo cabeçalho: logo, abas **Cliente** e **Atacado [cliente]**, e Sacola com contagem. A sacola é a mesma nas duas.

### Cliente, rota `/`

A versão elaborada **[cliente]**. Ordem:

1. **Abertura.** Frasco HF em 3D que borrifa em ciclo contínuo. Título, preços e botão "Ver os perfumes". Ao rolar, a câmera entra na névoa, ela cobre a tela e se desfaz sobre o catálogo.
2. **Perfumes.** Busca, filtro Todos, Masculinos e Femininos, e cartões. Mostra 12 e depois todos. Cada cartão tem frasco HF, código, referência, características e botões de 100 mL e 30 mL com preço.
3. **Como funciona [proposta].** Seção presa com o celular em perspectiva: procurar, escolher, enviar.
4. **Chamada para o atacado.** Uma frase e o link.
5. **A loja [proposta].** Conteúdo do Instagram: "+20 mil clientes atendidos", varejo e atacado, envio para todo o Brasil, presença na Hairnor 2026 e link para o perfil, https://www.instagram.com/hfparfum_1/. O estudo ainda não tem esta seção. Fotos de clientes e criadores só entram com autorização.
6. **Dúvidas [proposta].** Só respostas confirmadas: não é o perfume original, é inspirado; tamanhos e preços; como comprar; como funciona o atacado; pagamento e entrega se combinam no WhatsApp. O estudo ainda não tem esta seção.
7. **Rodapé.** Aviso de que a HF não tem vínculo com as marcas citadas, e que nomes e fotos dos originais servem só como referência olfativa.

"Scroll infinito" foi entendido assim **[escolha técnica]**: o spray não para enquanto o visitante está na abertura, e a rolagem leva ao catálogo. A rolagem em si não é infinita, porque isso impediria chegar aos perfumes.

### Atacado, rota `/atacado`

A versão direta **[cliente]**. Sem abertura, sem animação e sem fotos.

- Título, uma frase, filtro e a lista dos 52 com quantidade de 100 mL e de 30 mL em cada linha.
- Resumo sempre visível: total de unidades, quanto falta para 10 e "Enviar pedido". No celular, fica preso embaixo da tela.
- "Enviar pedido" só libera com 10 unidades. O envio registra o pedido no painel.
- "Só quero a tabela de preços" abre uma mensagem simples no WhatsApp. Não vira pedido no painel.
- Nenhum preço de varejo ou de atacado aparece nesta página.

### Perfume original no cartão [cliente]

- **Computador:** ao passar o cursor na imagem, o frasco HF se desfaz em névoa e o frasco original aparece, com o texto "Original: Sauvage Dior". Ao sair, volta o frasco HF.
- **Celular:** não existe cursor, e a maior parte do público está no celular. O toque na imagem faz a troca, e outro toque desfaz. Só um cartão fica aberto por vez **[proposta]**.
- **Teclado:** a imagem é um botão, e Enter faz a troca.
- O nome do original está sempre escrito no cartão. Quem não descobre a troca não perde informação.
- Perfume sem foto do original mostra só o frasco HF, sem a troca.

### Busca [proposta]

- Filtra os cartões enquanto o visitante digita.
- Encontra por referência ("sauvage"), código ("HF05", "5") e característica ("doce").
- Ignora acento, maiúscula e pontuação. "Chanel n 5" e "jadore" funcionam.
- Sem resultado, mostra uma mensagem e como voltar à lista completa.

### Sacola [proposta]

- Fica salva no aparelho do visitante.
- Junta itens iguais de mesmo tamanho. Permite aumentar, diminuir e remover.
- **Até 9 unidades é varejo:** mostra total e "Faltam N para o preço de atacado".
- **Com 10 ou mais é atacado:** o total some, aparece "Atacado", e a mensagem pede o preço. As 10 unidades somam qualquer perfume e tamanho **[cliente]**. A página pode dizer que o preço de atacado é melhor, e que a loja informa o valor por unidade no WhatsApp.
- Limite de 999 unidades por item **[escolha técnica]**.
- Perfume que esgotou ou saiu do catálogo depois de entrar na sacola é avisado e retirado ao abrir a sacola.

### Mensagem do WhatsApp [proposta]

```
Oi, HF! Quero fazer este pedido:

HF05 (ref. Sauvage Dior), 100 mL: 2
HF22 (ref. Scandal), 30 mL: 1

Total: R$ 290
Pedido K7P2
```

No atacado, a primeira linha é "Oi, HF! Quero comprar no atacado:" e a linha do total vira "Total: 11 unidades. Pode me passar o valor por unidade?".

### Envio sem travar [escolha técnica]

- O botão é um link normal para `wa.me`. Navegadores de celular bloqueiam janelas abertas depois de uma espera, então nada espera o servidor.
- O navegador cria o código do pedido e um identificador único, e manda o registro em paralelo.
- O registro repetido com o mesmo identificador não cria outro pedido.
- Tocar de novo no botão reaproveita o código só se a sacola e os preços forem os mesmos e o primeiro envio tiver menos de 24 horas. Fora disso, nasce outro pedido. Assim, quem repete a compra semanas depois gera um pedido novo.
- A sacola continua cheia após o envio, com o aviso "Pedido K7P2 aberto no WhatsApp" e a opção de esvaziar.
- Se o registro falha, o WhatsApp abre do mesmo jeito. O dono ainda pode lançar por "Nova venda".
- O catálogo já vem dentro da página, sem uma segunda busca no servidor. Se o banco falhar, o servidor usa a última cópia em memória. Com o servidor inteiro fora do ar, a página também sai do ar, e isso é aceito.

### Código do pedido [escolha técnica]

Quatro caracteres, sem letras e números que se confundem (0, O, 1, I, L). Dois pedidos podem, raramente, ter o mesmo código. O painel mostra data e itens ao lado, e a busca traz os dois.

## 6. O painel do dono

Rota `/painel`, fora dos buscadores, com o mesmo visual. Feito primeiro para celular. Uma conta, com senha **[proposta]**.

### Resumo

- Período: hoje, 7 dias, mês atual ou datas escolhidas. Abre no mês atual.
- Total vendido, número de vendas, unidades e pedidos aguardando.
- Mais vendidos por unidade.
- Vendas por canal, e divisão entre varejo e atacado.

Só entra aqui o que o dono confirmou ou lançou. Pedido aguardando é contado à parte.

### Pedidos

- Lista do mais novo para o mais antigo, com busca por código e filtro por estado: **aguardando**, **vendido**, **não fechou**.
- **Vendido** abre uma conferência com itens, quantidades, data e valor. No varejo o valor vem preenchido. No atacado vem vazio e é obrigatório. O dono pode corrigir itens, porque o cliente costuma mudar o pedido na conversa.
- O pedido original fica guardado como chegou. A venda guarda o que de fato saiu.
- **Não fechou** é um toque. As duas marcações podem ser desfeitas. Desfazer "Vendido" tira a venda do resumo.

### Vendas

- Lista de todas as vendas, do site e lançadas.
- **Nova venda:** perfumes, tamanhos, quantidades, valor total, canal (WhatsApp, Instagram, feira), varejo ou atacado, data e observação opcional.
- O valor de varejo é sugerido pelos preços atuais. O dono pode mudar.
- O tipo é sugerido pela quantidade, e o dono pode mudar.
- Vendas podem ser editadas e excluídas. A exclusão oferece "Desfazer".

### Perfumes

- Preço padrão de cada tamanho, válido para todos.
- Por perfume: código, referência, características, masculino ou feminino, foto do perfume original.
- Não há preço diferente por perfume. A página promete o mesmo preço para todos, e o cliente informou só dois preços **[escolha técnica]**. Se surgir uma exceção, entra depois.
- **Esgotado** por tamanho: aparece na página, sem botão de compra.
- **Oculto:** some da página, continua nas vendas antigas.
- Incluir perfume novo. O código não pode repetir. Perfume com venda ou pedido não pode ser apagado, só ocultado.
- Mudança de preço vale para novos pedidos. Pedidos e vendas antigos guardam o preço da época.

### Acesso [escolha técnica]

- A conta é criada por um comando no servidor. A senha é trocada no painel, ou pelo mesmo comando se for esquecida.
- Sessão de 30 dias em cookie seguro. "Sair" encerra a sessão. Trocar a senha encerra todas as outras.
- Tentativas erradas de senha são limitadas.

## 7. Construção [escolha técnica]

- `backend/`: FastAPI, SQLAlchemy, Alembic e SQLite. Um dono e poucas centenas de pedidos por semana cabem com folga. O endereço do banco é configuração, então Postgres continua possível.
- `frontend/`: React, TypeScript e Vite. GSAP com ScrollTrigger na seção presa. O painel é carregado à parte, para não pesar na página.
- Em produção, um só contêiner: o FastAPI entrega a API e os arquivos do React. Banco e fotos enviadas ficam em um volume.
- Serve em qualquer hospedagem com contêiner e disco permanente. A Vercel não atende a esse formato por não ter disco permanente.
- Dinheiro em centavos inteiros. Datas gravadas em UTC e agrupadas no fuso de São Paulo.

### Dados

| Tabela | Conteúdo |
|---|---|
| `perfumes` | código, referência, características, gênero, esgotado por tamanho, oculto, foto do original |
| `precos` | preço padrão de 30 e 100 mL |
| `pedidos` | identificador único, código, tipo, estado, total calculado, data |
| `itens_pedido` | perfume, tamanho, quantidade, preço unitário da época |
| `vendas` | pedido de origem opcional, canal, tipo, valor, data, observação, exclusão reversível |
| `itens_venda` | perfume, tamanho, quantidade |
| `conta`, `sessoes` | senha protegida por hash e sessões ativas |

O canal de uma venda vinda de pedido é "site". O catálogo inicial vem do Anexo A.

### Regras do servidor

- O servidor recalcula tipo e total com os preços do banco. Não confia nos valores enviados pelo navegador.
- Se o total visto pelo cliente for diferente do calculado, o pedido guarda os dois e o painel avisa.
- O registro público tem limite por visitante e limite de tamanho. O endereço IP é usado só para esse limite, em memória, e não é gravado. Cabeçalhos de proxy só valem quando o proxy é configurado como confiável.
- Nenhum dado pessoal do cliente é guardado: nem nome, nem telefone.
- Todas as rotas do painel exigem sessão. Ações de escrita conferem a origem da requisição.
- Fotos enviadas: JPEG, PNG ou WebP até 8 MB, conferidas, reduzidas e regravadas em WebP sem metadados.
- Em modo de produção, o servidor não inicia sem o número do WhatsApp e sem a chave de sessão.

### Cópia de segurança

O painel será o único registro de vendas do dono. O servidor faz uma cópia do banco por dia e guarda as últimas 30, com um comando para restaurar. A perda máxima é de um dia. A cópia fora do servidor é obrigatória para publicar, e o destino depende da hospedagem.

### Imagens e cena 3D

- **Frascos reais.** O cliente enviou em 29/12/2026 uma foto de cada: rótulo preto, tampa dourada clara e líquido amarelado para os masculinos; rótulo branco, tampa cobre e líquido pêssego para os femininos. Os cartões usam essas fotos, com o fundo recortado.
- **Frasco da abertura.** Modelo 3D com as medidas, o rótulo, o líquido e a cor de metal do frasco preto real. Para borrifar, ele aparece sem a tampa, com a válvula à mostra. A foto enviada tem a tampa, então o desenho da válvula é uma interpretação **[escolha técnica]**.
- **Logo.** Redesenhado em vetor sobre o rótulo: círculo, monograma HF manuscrito e "Parfum". Vale para cabeçalho, ícone do site, rótulo do frasco 3D e imagem de compartilhamento.
- **Spray.** Desenhado ao vivo com three.js, em um ciclo de 3,6 s sem emenda. Foi preferido a um vídeo gerado por IA, que custa créditos e deforma o rótulo, e a uma filmagem, que depende do dono. Uma filmagem real pode substituir a cena depois.
- **Carregamento.** A abertura mostra primeiro uma imagem parada da mesma cena. O 3D carrega depois, em arquivo separado. Aparelho sem suporte a 3D fica com a imagem.
- **Pausa.** Botão "Pausar" na abertura, exigido para movimento contínuo.
- **Originais.** Uma foto por perfume, com fundo recortado, guardada com o catálogo. O dono pode trocar a foto pelo painel. O Anexo B lista a origem de cada uma.

## 8. Qualidade exigida

- **Acessibilidade:** WCAG 2.2 AA. Tudo funciona por teclado, com foco visível. Alvos de toque de 44 px. A cena 3D é decorativa e fica escondida de leitores de tela.
- **Movimento reduzido:** a abertura vira uma imagem parada, sem névoa cobrindo a tela. A seção presa vira conteúdo comum, com os três passos visíveis.
- **Telas:** 360 px até 1920 px, sem rolagem horizontal.
- **Seção presa no celular:** ela precisa funcionar em celulares comuns, inclusive dentro do navegador do Instagram, que é a entrada principal. A cena se ajusta à altura disponível e prende a partir de 560 px de altura. Abaixo disso, vira conteúdo comum. O estudo ainda não faz esse ajuste.
- **Velocidade no celular:** conteúdo principal em até 2,5 s em 4G simulado, sem saltos de layout. Meta de até 200 KB de JavaScript comprimido na página pública, sem contar o arquivo da cena 3D, que carrega depois.
- **Compartilhamento:** título, descrição e imagem próprios quando o link é enviado no WhatsApp e no Instagram.
- **Falhas:** nenhuma falha de registro aparece como erro para o visitante. No painel, cada falha mostra o que houve e "Tentar de novo", sem perder o que foi digitado.

### Como será testado

- Backend: testes automáticos de regras de preço, atacado, repetição de envio, acesso ao painel, resumo por período e fuso.
- Frontend: testes automáticos de busca, sacola e texto da mensagem.
- Fluxos completos com agent-browser, em celular e computador:
  1. Buscar, ver o original, pôr na sacola e conferir o link do WhatsApp.
  2. Passar de 9 para 10 unidades e conferir que o total some. Montar um pedido na página de atacado.
  3. Enviar com o servidor de registro fora do ar.
  4. Entrar no painel, achar o pedido pelo código, marcar como vendido e ver o resumo mudar.
  5. Lançar uma venda de feira.
  6. Mudar preço e esgotar um tamanho, e conferir na página.
- Revisão visual com as ferramentas do impeccable antes da entrega.

## 9. Ordem de entrega [proposta]

Primeiro a página, depois o painel. Os dois são entregues juntos, rodando localmente em contêiner e testados. A publicação é um passo separado, porque depende da hospedagem e do domínio.

## 10. O que falta receber

| Item | Efeito enquanto não chega |
|---|---|
| Foto do frasco de 30 mL | Os cartões mostram o de 100 mL |
| Direito de uso das 52 fotos dos originais | Construção segue. É decisão do dono antes de publicar |
| Hospedagem, domínio e destino da cópia de segurança | Construção segue. Publicação não |
| Autorização para fotos de clientes e criadores | A seção "A loja" sai só com texto |

Respondido em 29/12/2026: número do WhatsApp, fotos dos dois frascos de 100 mL, soma livre das 10 unidades, e as versões HF11, HF28, HF31, HF33 e HF52, que estão certas.

**Risco de marca e de imagem:** mostrar o frasco original aumenta o risco em relação a citar só o nome. As fotos pertencem às marcas ou a quem as publicou, e não há licença para usá-las. O cliente foi avisado do risco de marca antes de pedir o recurso. O aviso no rodapé não elimina o risco. O dono deve decidir, de preferência com um advogado, antes de publicar. O recurso pode ser desligado por uma configuração, e a página continua completa sem ele.

## 11. Fica com quem constrói

Divisão em componentes, bibliotecas menores, formato exato das rotas da API, organização dos testes, detalhes de layout das seções "A loja" e "Dúvidas" e das telas do painel, desde que sigam o visual do estudo.

## Anexo A. Catálogo inicial

52 perfumes: 29 masculinos (`m`) e 23 femininos (`f`). Não existe HF17. A grafia foi corrigida em relação ao PDF, e os nomes foram conferidos na internet em 27/12/2026.

```
HF01|m|One Million|Oriental, amadeirado
HF02|m|212 VIP Men|Especiado, amadeirado
HF03|m|212 VIP Black|Absinto, baunilha
HF04|m|Bleu de Chanel|Toranja, incenso
HF05|m|Sauvage Dior|Fresco, versátil
HF06|m|Sauvage Elixir|Especiado, potente
HF07|m|Armani Code|Elegante, sedutor
HF08|m|Acqua di Gio|Aquático, fresco
HF09|m|Issey Miyake|Cítrico, floral
HF10|m|Phantom|Futurista, adocicado
HF11|m|Azzaro The Most Wanted|Doce, noturno
HF12|m|Invictus Parfum|Fresco, intenso
HF13|m|Creed Aventus|Frutado, esfumaçado
HF14|m|Hacivat|Cítrico, amadeirado
HF15|m|Silver Scent|Doce, marcante
HF16|m|Percival|Aromático, fresco
HF18|f|212 VIP Rosé|Frutado, efervescente
HF19|f|Lady Million|Doce, sofisticado
HF20|f|La Vie Est Belle|Muito doce, clássico
HF21|f|Good Girl|Floral, sedutor
HF22|f|Scandal|Noturno, intenso
HF23|f|Chloé|Romântico, limpo
HF24|f|Olympéa|Marinho, doce
HF25|f|Miss Dior|Romântico, elegante
HF26|f|L'Interdit|Floral branco, intenso
HF27|f|Libre|Empoderado, elegante
HF28|f|My Way|Floral, frutado
HF29|f|J'adore|Clássico, luminoso
HF30|f|Sabah Al Ward|Doce, oriental
HF31|f|Angel|Gourmand, polarizador
HF32|f|Chanel Nº 5|Atalcado, vintage
HF33|f|Fame Couture|Floral, adocicado
HF34|f|Delina|Elegante, romântico
HF35|f|212 Sexy|Sensual, especiado
HF36|f|Sì Passione|Frutado, intenso
HF37|f|Valaya|Limpo, sofisticado
HF38|f|Coco Mademoiselle|Cítrico, elegante
HF39|f|So Scandal|Doce, lácteo
HF40|f|Light Blue|Cítrico, veranil
HF41|m|Stronger|Doce, quente
HF42|m|Althair|Quente, especiado
HF43|m|Bad Boy|Especiado, noturno
HF44|m|Versace Eros|Fresco, baladeiro
HF45|m|Baccarat Rouge 540|Luxuoso, amadeirado
HF46|m|Montblanc Explorer|Fresco, amadeirado
HF47|m|Angels' Share|Alcoólico, quente
HF48|m|Erba Pura|Frutado, potente
HF49|m|Tom Ford Oud Wood|Refinado, amadeirado
HF50|m|Ferrari Black|Frutado, casual
HF51|m|Azzaro Wanted|Vibrante, doce
HF52|m|Acqua di Gio Profondo|Profundo, aquático
HF53|m|God of Fire|Oriental, amadeirado
```

## Anexo B. Origem das fotos dos originais

Fotos de produto consultadas na Fragrantica em 27/12/2026, em 375 x 500 px. O número é o da página do perfume no site. São de terceiros, sem licença de uso.

```
HF01 3747
HF02 12865
HF03 46093
HF04 9099
HF05 31861
HF06 68415
HF07 75126
HF08 410
HF09 721
HF10 68226
HF11 66826
HF12 90433
HF13 9828
HF14 44174
HF15 12947
HF16 51037
HF18 22857
HF19 9045
HF20 14982
HF21 39681
HF22 45651
HF23 1733
HF24 31666
HF25 68905
HF26 51488
HF27 56077
HF28 62036
HF29 210
HF30 64579
HF31 704
HF32 40069
HF33 100896
HF34 43871
HF35 306
HF36 48002
HF37 78574
HF38 611
HF39 60942
HF40 485
HF41 100895
HF42 84109
HF43 55449
HF44 16657
HF45 46066
HF46 52002
HF47 62615
HF48 55157
HF49 1826
HF50 25064
HF51 38686
HF52 106317
HF53 72381
```

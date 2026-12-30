# Contrato da API

Vale para `backend/` e `frontend/`. Mudou aqui, muda nos dois lados.

## Regras gerais

- JSON em UTF-8. Dinheiro em **centavos inteiros**. `ml` é `100` ou `30`. `genero` é `m` ou `f`.
- `criado_em` é ISO 8601 em UTC, com `Z`. `data` é dia civil em São Paulo, `AAAA-MM-DD`.
- `tipo` é `varejo` ou `atacado`. `canal` é `site`, `whatsapp`, `instagram` ou `feira`.
- Erro: `{"erro": "frase em português para a pessoa", "campo": "nome do campo" | null}`. Vale também para validação (422).
- Escritas em `/api/painel/*` exigem `Origin` igual ao endereço do site. Senão, 403.
- Listas do painel vêm da mais nova para a mais antiga, em páginas de 30. `proximo` é o valor de `antes` da página seguinte, ou `null`. Ele é opaco: deve voltar como veio, sem ser lido nem montado. Em pedidos é um número; em vendas, um texto. `antes` malformado ou desconhecido devolve `422` com `campo: "antes"`.

## Público

### `GET /api/catalogo`

```json
{
  "whatsapp": "5581999030349",
  "minimo_atacado": 10,
  "originais": true,
  "precos": {"100": 12000, "30": 5000},
  "precos_atacado": {"100": 5990},
  "perfumes": [
    {"codigo": "HF05", "ref": "Sauvage Dior", "notas": "Fresco, versátil", "genero": "m", "esgotado": [30], "foto": "/fotos/HF05-1a2b3c4d.webp"}
  ]
}
```

- Perfume oculto não aparece. `foto` é `null` sem foto, e sempre `null` com `originais: false`.
- `precos_atacado` vale a partir de `minimo_atacado` unidades. O tamanho que falta tem o valor combinado na conversa.
- A mesma estrutura vem dentro do HTML, em `<script id="dados" type="application/json">`. Em desenvolvimento, sem esse elemento, o site busca esta rota.

### `POST /api/pedidos`

```json
{"id": "6f1c0e5e-6d7b-4f0c-9a3e-0f5b7c1d2e3f", "codigo": "K7P2", "total": 29000, "itens": [{"codigo": "HF05", "ml": 100, "qtd": 2}]}
```

- `total` é o que o visitante viu, ou `null` no atacado com um tamanho fora de `precos_atacado`.
- `codigo` tem 4 caracteres de `ABCDEFGHJKMNPQRSTUVWXYZ23456789`.
- `201 {"codigo": "K7P2"}` quando cria. `200` com o mesmo corpo se o `id` já existe, sem criar outro.
- `422` para item inexistente, `qtd` fora de 1 a 999, lista vazia ou com mais de 200 itens. Itens iguais são somados. Perfume oculto ou esgotado é aceito, porque o visitante podia estar com a página antiga.
- `413` acima de 64 KB. `429` acima de 60 pedidos em 10 minutos por endereço.

### `GET /saude`

`200 {"ok": true}` se o banco responde. Senão, `503`.

## Painel

Sessão no cookie `hf_sessao` (HttpOnly, SameSite=Lax, 30 dias, Secure em produção). Sem sessão: `401`.

Corpo de até 256 KB em todas as rotas do painel, menos o envio de foto, que tem limite próprio. Acima disso, `413`, mesmo sem sessão.

| Rota | Corpo | Resposta |
|---|---|---|
| `POST /api/painel/entrar` | `{"senha": "…"}` | `204`, `401`, `429` após 10 erros em 15 minutos |
| `POST /api/painel/sair` | | `204` |
| `GET /api/painel/eu` | | `200 {"ok": true}` ou `401` |
| `POST /api/painel/senha` | `{"atual": "…", "nova": "…"}` | `204`. De 10 a 200 caracteres. Encerra as outras sessões. `422` com `campo: "atual"` se a senha atual não confere, ou `"nova"` se a nova não vale. `429` como em `entrar`, na mesma contagem |
| `GET /api/painel/resumo?de=&ate=` | | `Resumo` |
| `GET /api/painel/pedidos?estado=&busca=&antes=` | | `{"itens": [Pedido], "proximo": 12}` |
| `POST /api/painel/pedidos/{id}/vendido` | `Fechamento` | `201 Venda`, `409` se já está vendido |
| `POST /api/painel/pedidos/{id}/nao-fechou` | | `200 Pedido`, `409` se está vendido |
| `POST /api/painel/pedidos/{id}/reabrir` | | `200 Pedido`. Desfaz as duas marcas. A venda ligada sai do resumo |
| `GET /api/painel/vendas?de=&ate=&canal=&antes=` | | `{"itens": [Venda], "proximo": "2026-12-29.41"}` |
| `POST /api/painel/vendas` | `NovaVenda` | `201 Venda`. `200` com a mesma venda se a `chave` já existe |
| `PUT /api/painel/vendas/{id}` | `NovaVenda` sem `chave` | `200 Venda`. Venda do site envia `canal: "site"`, que não muda |
| `DELETE /api/painel/vendas/{id}` | | `204`. Venda de pedido devolve o pedido para `aguardando` |
| `POST /api/painel/vendas/{id}/restaurar` | | `200 Venda`, `409` se o pedido ganhou outra venda |
| `GET /api/painel/perfumes` | | `{"precos": {"100": 12000, "30": 5000}, "precos_atacado": {"100": 5990}, "perfumes": [PerfumePainel]}` |
| `POST /api/painel/perfumes` | `{"codigo", "ref", "notas", "genero"}` | `201 PerfumePainel`, `409` se o código existe |
| `PUT /api/painel/perfumes/{codigo}` | `{"ref", "notas", "genero", "esgotado": [30], "oculto": false}` | `200 PerfumePainel` |
| `DELETE /api/painel/perfumes/{codigo}` | | `204`, `409` se tem pedido ou venda |
| `PUT /api/painel/perfumes/{codigo}/foto` | `multipart`, campo `arquivo` | `200 PerfumePainel`, `413` acima de 8 MB, `422` se não é JPEG, PNG ou WebP, `409` com os originais desligados |
| `DELETE /api/painel/perfumes/{codigo}/foto` | | `200 PerfumePainel` |
| `PUT /api/painel/precos` | `{"100": 12000, "30": 5000}` | `200` com o mesmo corpo |

### Estruturas

```ts
type Item = { codigo: string; ml: 100 | 30; qtd: number };
type ItemComRef = Item & { ref: string };

type Pedido = {
  id: number; codigo: string; tipo: Tipo; estado: "aguardando" | "vendido" | "nao_fechou";
  total: number | null;        // calculado pelo servidor, null se falta combinar o valor de um tamanho
  total_visto: number | null;  // o que o visitante viu
  divergente: boolean;         // os dois acima são diferentes
  criado_em: string; venda_id: number | null;
  itens: (ItemComRef & { preco: number })[];  // preço de varejo da época, por unidade
};

type Fechamento = { itens: Item[]; valor: number; data: string; tipo: Tipo; observacao: string };
type NovaVenda = Fechamento & { canal: "whatsapp" | "instagram" | "feira"; chave: string }; // chave: UUID

type Venda = {
  id: number; pedido_codigo: string | null; canal: Canal; tipo: Tipo; valor: number;
  data: string; observacao: string; itens: ItemComRef[];
};

type Resumo = {
  total: number; vendas: number; unidades: number;
  aguardando: number;                                                // todos os pedidos em aberto, sem período
  mais_vendidos: { codigo: string; ref: string; unidades: number }[]; // até 10
  por_canal: { canal: Canal; vendas: number; total: number }[];
  por_tipo: { tipo: Tipo; vendas: number; unidades: number; total: number }[];
};

type PerfumePainel = {
  codigo: string; ref: string; notas: string; genero: "m" | "f";
  esgotado: number[]; oculto: boolean; foto: string | null; usado: boolean; // usado: não pode ser apagado
};
```

- `valor` vai de 1 a 100.000.000 centavos. `data` não pode ser futura nem anterior a `2020-01-01`. Números são inteiros JSON (`true`, `"10"` e `10.0` são recusados) e datas são texto `AAAA-MM-DD`. `observacao` tem até 500 caracteres. `codigo` de perfume segue `HF` e 2 a 4 dígitos.
- Preço de cada tamanho vai de R$ 1 a R$ 100.000 (100 a 10.000.000 centavos), e os dois são obrigatórios. `ref` tem de 1 a 60 caracteres e `notas` de 1 a 80, sem contar os espaços das pontas. A recusa diz o limite.
- `ref`, `notas` e `observacao` não aceitam caracteres de controle ou invisíveis (categorias Unicode `Cc` e `Cf`). Só `observacao` aceita quebra de linha, tabulação e o U+200D que junta emojis.
- Com as fotos dos originais desligadas, `foto` é `null` também no painel, e enviar foto responde `409`.
- `de` e `ate` são incluídos no período. `de` depois de `ate` devolve `422`.

# Relatorios

A tela de relatorios usa dados reais de movimentacoes e resumo de estoque. O usuario seleciona periodo e aciona Gerar Relatorio; a tela consulta a API, atualiza os cards e mostra a tabela com os movimentos filtrados.

## Endpoints

- `GET /api/reports/stock-summary?from=&to=`
- `GET /api/reports/stock-movements?from=&to=&type=&productId=`
- `GET /api/reports/export.csv?from=&to=&type=&productId=`

Os filtros de periodo sao aplicados no backend. Quando a data inicial e maior que a final, a API retorna erro de periodo invalido e o frontend exibe a mensagem. Quando nao ha dados no periodo, a tela mostra estado vazio e a exportacao CSV ainda retorna arquivo valido com cabecalho.

## Exportacao CSV

A exportacao usa os mesmos filtros da tela. O arquivo inclui data, produto, codigo, tipo, quantidade, observacao e status historico do produto. Produtos inativos continuam aparecendo em relatorios quando existem movimentacoes historicas.

PDF ficou fora do P1 porque CSV ja entrega exportacao real com menor risco. PDF pode entrar depois como melhoria visual.

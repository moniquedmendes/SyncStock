# Dashboard

A tela de dashboard funciona com dados reais vindos de `GET /api/dashboard/summary`. Ela nao usa numeros fixos para os indicadores principais. Ao abrir a tela, o frontend carrega a API, mostra loading enquanto busca os dados, exibe erro quando a chamada falha e renderiza os cards, graficos e lista recente quando a resposta chega.

## Dados Exibidos

- Total de produtos ativos.
- Produtos com estoque baixo.
- Movimentacoes do periodo.
- Fornecedores ativos.
- Itens totais em estoque.
- Valor total estimado do estoque.
- Media de movimentacoes por dia.
- Movimentacoes recentes.
- Distribuicao por categoria.
- Tendencia mensal de entradas e saidas.

Produtos inativos nao entram como produtos ativos nos indicadores operacionais. Movimentacoes recentes vem ordenadas da mais nova para a mais antiga. O valor de estoque e os totais sao calculados no backend, nos services, para manter consistencia com relatorios.

## Fluxo

1. Usuario autenticado acessa o frontend.
2. `DashboardScreen` chama `fetchDashboardSummary`.
3. O Next encaminha `/api/dashboard/summary` para o backend.
4. O service consulta produtos e movimentacoes no banco.
5. A tela renderiza indicadores, graficos e historico recente.

Esse comportamento foi coberto por testes de API, testes de componente e pelo fluxo E2E de demo.

# Arquitetura Next + API

O SyncStock usa o Next.js como interface oficial e a API ASP.NET como contrato oficial de dados e regras. O caminho principal do usuario e acessar o frontend, que chama endpoints `/api/*`; esses endpoints validam entrada, aplicam permissao e delegam regra de negocio para services.

```text
Next.js -> /api/* -> Controllers Api -> Services -> EF Core -> SQL Server
```

O MVC antigo nao foi removido. Ele fica preservado como historico tecnico do projeto e como referencia de evolucao, mas nao deve receber novas funcionalidades. Manter esse codigo reduz risco perto da entrega e permite comparar a migracao sem quebrar partes antigas.

Regras novas devem entrar nos services. Telas novas devem ficar no Next. Comunicacao nova deve passar por API. Assim, dashboard, produtos, movimentacoes, relatorios, usuarios e configuracoes usam o mesmo backend e evitam dados duplicados no React.

## APIs Principais

- `POST /api/auth/login`: autentica e cria cookie de sessao.
- `GET /api/auth/me`: valida sessao atual.
- `GET /api/auth/csrf`: emite token para mutacoes autenticadas por cookie.
- `GET /api/dashboard/summary`: retorna indicadores e movimentacoes recentes.
- `GET /api/products`: lista produtos por status `active`, `inactive` ou `all`.
- `POST /api/products`, `PUT /api/products/{id}`, `PATCH /api/products/{id}/deactivate`, `PATCH /api/products/{id}/reactivate`: manutencao administrativa de produtos.
- `POST /api/stock-movements`: registra entrada ou saida de estoque.
- `GET /api/stock-movements`: lista historico com filtros de periodo, tipo e produto.
- `GET /api/reports/stock-summary`, `GET /api/reports/stock-movements`, `GET /api/reports/export.csv`: relatorios reais.
- `GET /api/users` e mutacoes de usuarios: administracao de perfis.
- `GET /api/settings` e `PUT /api/settings`: configuracoes persistentes.

## Seguranca Minima

Mutacoes autenticadas por cookie usam `X-CSRF-TOKEN`. Rotas administrativas exigem perfil Admin. Operador pode usar fluxos operacionais, mas nao gerencia usuarios, configuracoes ou produtos. Erros de validacao retornam `ProblemDetails` para o frontend mostrar mensagens consistentes.

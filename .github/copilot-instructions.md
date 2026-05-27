# Copilot Review Instructions

Revise pull requests do SyncStock com foco em regressao funcional, API, autorizacao e testes.

## Arquitetura esperada

- Backend: ASP.NET Core MVC + Web API no mesmo projeto.
- Frontend oficial: Next.js em `sync-stock-front/`.
- MVC antigo permanece como historico durante a migracao.
- Novas funcionalidades devem entrar via Next + `/api/*`.
- Regras de negocio devem ficar em services, nao em componentes React.

## Bloqueadores

- Novo mock em fluxo que ja possui API real.
- Acesso direto a banco fora das camadas existentes.
- API administrativa sem autorizacao server-side.
- Mutacao sem validacao server-side.
- Alteracao que quebra MVC legado sem justificativa.
- Teste backend, teste frontend, lint ou build falhando.
- Regressao no ratchet de coverage.
- Secret, token ou connection string real commitado.

## Testes esperados

- Backend: xUnit para controllers/API/services afetados.
- Frontend: Vitest + Testing Library para comportamento de tela.
- Mudanca visual relevante deve ter smoke manual no navegador.
- Fluxo novo deve cobrir loading, erro e estado vazio quando consome API.

## Quality Gate

- Checks obrigatorios: `Security audit`, `Backend validation`, `UI validation`, `Tests & ratchet`, `Docker image gate`.
- SonarCloud e advisory salvo se branch protection tornar obrigatorio.
- Comentarios devem diferenciar bloqueador real de sugestao.

## Tom

Seja direto e tecnico. Use `Bloqueador:` quando impedir merge. Use `Sugestao:` para melhoria opcional.

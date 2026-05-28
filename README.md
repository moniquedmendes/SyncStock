# SyncStock

Sistema web de controle de estoque com backend ASP.NET Core e frontend Next.js.

O fluxo oficial do sistema e:

```text
Usuario -> Next.js -> API ASP.NET -> Services -> EF Core -> Banco
```

O MVC antigo permanece no repositorio como historico tecnico e compatibilidade, mas novas funcionalidades entram pelo frontend Next.js consumindo endpoints `/api/*`.

## Stack

- Backend: ASP.NET Core MVC / Web API em .NET 10
- Frontend: Next.js 16, React 19 e TypeScript
- Banco: SQL Server via Entity Framework Core
- Autenticacao: cookie server-side compartilhado pela API
- Testes: xUnit no backend, Vitest + Testing Library no frontend
- Quality Gate: GitHub Actions + scripts locais `qg-doc` e `qg-chk`

## Funcionalidades

- Login com usuario administrador inicial (`admin` / `admin123`)
- Dashboard com indicadores reais do estoque e movimentacoes recentes
- Cadastro, edicao, inativacao, reativacao e busca de produtos
- Registro de entradas e saidas de estoque
- Historico de movimentacoes usando `GET /api/stock-movements`
- Relatorios com filtro por periodo, resumo e exportacao CSV
- Gestao de usuarios e perfis Admin/Operador
- Configuracoes persistentes do sistema
- Tema vermelho oficial aplicado no front

## Como Rodar

Backend:

```powershell
cd D:\Dev\Repos\SyncStock
dotnet run --launch-profile "http"
```

Frontend:

```powershell
cd D:\Dev\Repos\SyncStock\sync-stock-front
$env:SYNC_STOCK_API_ORIGIN="http://localhost:5019"
npm.cmd install
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Abra `http://127.0.0.1:3000`.

## Validacao

Backend:

```powershell
cd D:\Dev\Repos\SyncStock
dotnet test tests\SyncStock.Backend.Tests\SyncStock.Backend.Tests.csproj
```

Frontend:

```powershell
cd D:\Dev\Repos\SyncStock\sync-stock-front
npm.cmd run test
npm.cmd run lint
npm.cmd run build
npm.cmd run test:coverage:ci
```

Quality Gate:

```powershell
cd D:\Dev\Repos\SyncStock
qg-doc
qg-chk
git diff --check
```

## Documentacao

- [Arquitetura Next + API](docs/arquitetura-next-api-mvc-historico.md)
- [Dashboard](docs/dashboard.md)
- [Relatorios](docs/relatorios.md)
- [Checklist de Demo](docs/demo-checklist.md)

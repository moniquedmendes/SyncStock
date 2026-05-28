# Checklist de Demo

## Preparacao

1. Subir backend:

```powershell
cd D:\Dev\Repos\SyncStock
dotnet run --launch-profile "http"
```

2. Subir frontend:

```powershell
cd D:\Dev\Repos\SyncStock\sync-stock-front
$env:SYNC_STOCK_API_ORIGIN="http://localhost:5019"
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

3. Acessar `http://127.0.0.1:3000`.

## Fluxo de Apresentacao

1. Login com `admin` / `admin123`.
2. Abrir Dashboard e confirmar cards com dados reais.
3. Criar produto.
4. Buscar produto pelo header.
5. Editar produto.
6. Registrar entrada de estoque.
7. Registrar saida de estoque.
8. Abrir Historico e filtrar por periodo.
9. Abrir Relatorios, selecionar periodo e gerar relatorio.
10. Exportar CSV.
11. Inativar produto.
12. Listar produtos inativos.
13. Reativar produto.
14. Criar usuario operador.
15. Entrar como operador e confirmar bloqueio em tela administrativa.
16. Voltar como admin e salvar configuracoes.
17. Recarregar configuracoes e confirmar persistencia.

## Validacao Automatizada

O teste `ApiDemoFlowTests` executa o fluxo de API de ponta a ponta em banco SQLite isolado. Ele cobre login, produtos, movimentacoes, historico, relatorios, dashboard, permissao de operador e configuracoes.

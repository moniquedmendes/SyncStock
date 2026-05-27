# Plano de Implementacao em Slices - SyncStock Funcional de Verdade

Data base: 2026-05-27
Branch de referencia: `front-branch`
Escopo: fechar o SyncStock como aplicacao funcional usando fluxo oficial Next + API, manter o MVC antigo apenas como historico e completar as partes que ainda parecem demonstrativas ou parciais.

## 1. Objetivo

Transformar o projeto em um sistema usavel ponta a ponta:

- Next.js como interface oficial.
- API ASP.NET como contrato oficial de dados e regra de negocio.
- MVC antigo preservado como historico do projeto, sem ser o caminho principal do usuario.
- Telas sem mock para fluxos centrais.
- Tema visual vermelho aplicado de forma real, nao apenas em botoes de erro.
- Testes e smoke checks cobrindo o que sera apresentado.

## 2. Estado atual usado como base

Este plano parte do checkout atual, que ja tem trabalho local nao consolidado. Antes de implementar qualquer slice nova, esse estado precisa ser estabilizado.

### Ja existe ou esta parcialmente implementado

- Autenticacao via API.
- Produtos via API.
- Cadastro de movimentacao via API.
- Historico de movimentacoes com `GET /api/stock-movements` em trabalho local.
- Relatorios consumindo movimentacoes reais em trabalho local.
- Exportacao CSV em trabalho local.
- Listagem de produtos inativos em trabalho local.
- Reativacao por `PATCH /api/products/{id}/reactivate` em trabalho local.
- Busca no header encaminhando para filtros/telas do front em trabalho local.
- Documentacao escrita sobre dashboard e migracao Next + API.

### Ainda precisa virar funcional de verdade

- Dashboard ainda precisa consumir dados reais do backend.
- Tela de usuarios ainda precisa sair de dados fixos.
- Tela de configuracoes ainda precisa persistir dados.
- Produtos ainda precisam manutencao completa: editar, inativar e regras de disponibilidade.
- Tema vermelho precisa ser aplicado como identidade visual do sistema.
- Relatorios precisam ficar completos o bastante para apresentacao: filtros, numeros consistentes e exportacao validada.
- MVC antigo precisa ficar documentado como historico, mas fora do fluxo oficial.
- Autorizacao por perfil, CSRF e auditoria ainda precisam decisao e implementacao minima.
- E2E precisa provar os fluxos principais em navegador.

## 3. Decisao de arquitetura

O fluxo oficial do projeto deve ser:

```text
Usuario -> Next.js -> API ASP.NET -> Services -> EF Core -> Banco
```

O MVC antigo nao deve ser removido neste ciclo. Ele fica preservado por dois motivos:

- serve como historico tecnico do projeto;
- reduz risco de apagar codigo que ainda pode ajudar na banca, comparacao ou recuperacao.

Porem, ele nao deve receber novas funcionalidades. Toda regra nova entra em `Services`, toda tela oficial entra no front Next.js e toda comunicacao passa por endpoint `/api`.

Regra pratica:

- se e fluxo novo, vai para Next + API;
- se e manutencao funcional, ajustar service/API e consumir no Next;
- se e MVC antigo, apenas manter compilando e documentar como legado/historico.

## 4. Regras para todos os slices

Cada slice deve ser pequena, testavel e com aceite claro.

- Nao criar novo mock quando existe API possivel.
- Nao duplicar regra de negocio no React.
- Nao misturar ajuste visual grande com regra de negocio no mesmo commit, exceto se for o slice do tema.
- Nao quebrar MVC antigo enquanto ele ainda compila no projeto.
- Nao remover codigo antigo sem decisao explicita.
- Nao avancar com teste quebrado sem registrar bloqueio real.
- Nao prometer tela pronta sem smoke check no navegador.
- Toda tela que usa API deve ter loading, erro e estado vazio.
- Toda mutacao deve ter confirmacao visual de sucesso ou erro.
- Toda API nova deve ter teste de autorizacao e pelo menos um teste de regra feliz.

## 5. Ordem obrigatoria

1. Slice 0 - Baseline e consolidacao do trabalho local.
2. Slice 1 - Tema vermelho oficial.
3. Slice 2 - Dashboard real.
4. Slice 3 - Produtos completos.
5. Slice 4 - Usuarios reais e perfis.
6. Slice 5 - Configuracoes persistentes.
7. Slice 6 - Relatorios finais.
8. Slice 7 - Seguranca e auditoria minima.
9. Slice 8 - E2E, documentacao final e demo.

Essa ordem evita construir relatorio em cima de metricas falsas, evita tema ficar para o fim e evita usuarios "bonitos" sem regra de permissao.

## 6. Slice 0 - Baseline e consolidacao

### Objetivo

Estabilizar o que ja existe antes de novas alteracoes.

### Entregas

- Revisar `git status`.
- Separar arquivos de codigo, docs, arquivos pessoais e artefatos gerados.
- Validar se as alteracoes locais ja implementadas devem virar commit unico ou commits por assunto.
- Rodar testes atuais.
- Confirmar qual URL da API e qual URL do Next serao usadas no smoke.
- Garantir que o Word corrigido e docs nao entrem misturados com codigo se nao fizer sentido.

### Arquivos provaveis

- `Controllers/Api/*`
- `Services/*`
- `Contracts/*`
- `sync-stock-front/components/*`
- `sync-stock-front/lib/*`
- `tests/SyncStock.Backend.Tests/*`
- `sync-stock-front/test/*`
- `docs/*`

### Criterios de aceite

- Branch com estado conhecido.
- Testes backend registrados.
- Testes frontend registrados.
- Build frontend registrado.
- Lista de arquivos gerados ou pessoais separada.

### Validacao

```powershell
cd D:\Dev\Repos\SyncStock
git status --short --branch
dotnet test tests\SyncStock.Backend.Tests\SyncStock.Backend.Tests.csproj

cd D:\Dev\Repos\SyncStock\sync-stock-front
npm.cmd run test
npm.cmd run lint
npm.cmd run build
```

## 7. Slice 1 - Tema vermelho oficial

### Objetivo

Aplicar o tema vermelho como identidade visual real do SyncStock.

### Por que vem cedo

O tema e requisito visivel de apresentacao. Se ficar para o fim, pode gerar retrabalho em graficos, botoes, sidebar, header, badges e estados.

### Entregas

- Trocar tokens principais em `globals.css`.
- Usar vermelho como cor primaria, nao apenas `destructive`.
- Ajustar graficos para paleta coerente com vermelho.
- Ajustar sidebar, header, botoes principais e estados ativos.
- Manter contraste acessivel.
- Evitar interface inteira em uma cor so.

### Direcao visual sugerida

- Primaria: vermelho fechado.
- Secundaria: cinza grafite/neutro.
- Fundo: claro ou escuro conforme design atual, mas sem azul dominante.
- Sucesso: verde discreto.
- Aviso: amarelo/ambar.
- Erro/destrutivo: vermelho mais forte que o primario.

### Arquivos provaveis

- `sync-stock-front/app/globals.css`
- `sync-stock-front/components/app-sidebar.tsx`
- `sync-stock-front/components/app-header.tsx`
- telas com cards, badges e graficos

### Criterios de aceite

- Tela nao parece mais azul como tema principal.
- Vermelho aparece em navegacao ativa, CTA, destaque e graficos.
- Texto continua legivel.
- Nenhum componente fica com contraste ruim.
- Build e lint passam.

### Validacao

```powershell
cd D:\Dev\Repos\SyncStock\sync-stock-front
npm.cmd run lint
npm.cmd run build
```

Smoke visual:

- Login.
- Dashboard.
- Produtos.
- Relatorios.
- Historico.
- Verificar desktop e mobile.

## 8. Slice 2 - Dashboard real

### Objetivo

Fazer a tela de dashboard funcionar com dados reais.

### Problema atual

O dashboard ainda tende a ser vitrine. Para o projeto ser funcional, os cards, graficos e lista recente precisam refletir banco/API.

### Backend

Criar endpoint:

```http
GET /api/dashboard/summary
```

Contrato sugerido:

```json
{
  "totalProducts": 0,
  "activeProducts": 0,
  "inactiveProducts": 0,
  "lowStockProducts": 0,
  "totalSuppliers": 0,
  "stockValue": 0,
  "movementsInPeriod": 0,
  "entriesInPeriod": 0,
  "exitsInPeriod": 0,
  "recentMovements": [],
  "categoryDistribution": [],
  "movementTrend": []
}
```

Filtros minimos:

```http
GET /api/dashboard/summary?from=2026-05-01&to=2026-05-27
```

Regras:

- Contar apenas produtos ativos nos indicadores operacionais principais.
- Separar produtos inativos em indicador proprio.
- Baixo estoque deve usar campo minimo ja existente ou regra definida no service.
- Valor de estoque deve ser calculado no backend.
- Tendencia de movimentacao deve usar movimentos reais.
- Dashboard e relatorios devem reaproveitar service comum para nao divergir.

### Frontend

Criar cliente:

- `sync-stock-front/lib/dashboard-api.ts`

Atualizar:

- `sync-stock-front/components/screens/dashboard-screen.tsx`

Estados obrigatorios:

- loading inicial;
- erro com botao tentar novamente;
- estado vazio sem dados;
- dados reais renderizados.

### Testes backend

- Sem login retorna `401` ou comportamento de auth esperado.
- Retorna totais corretos com seed controlada.
- Filtro por periodo muda tendencia e movimentos.
- Produtos inativos nao entram como ativos.
- Movimentacoes recentes vem ordenadas da mais nova para a mais antiga.

### Testes frontend

- Renderiza loading.
- Renderiza cards com retorno mockado da API.
- Renderiza erro quando API falha.
- Nao usa arrays fixos para metricas principais.

### Smoke

1. Criar produto.
2. Registrar entrada.
3. Registrar saida.
4. Abrir dashboard.
5. Confirmar que cards e movimentacoes recentes mudaram.

## 9. Slice 3 - Produtos completos

### Objetivo

Fechar manutencao real de produtos.

### API necessaria

Ja existem rotas de listagem/criacao e reativacao em trabalho local. Completar:

```http
PUT /api/products/{id}
PATCH /api/products/{id}/deactivate
PATCH /api/products/{id}/reactivate
GET /api/products?status=active
GET /api/products?status=inactive
GET /api/products?status=all
```

### Regras

- Produto com movimentacao nao deve ser excluido fisicamente.
- Inativar produto tira ele de seletores de movimentacao.
- Reativar produto devolve ele aos fluxos operacionais.
- Codigo/SKU, se existir, deve continuar unico.
- Edicao deve validar nome, categoria, fornecedor, quantidade minima e preco.
- Se produto inativo aparece em relatorio historico, precisa aparecer como historico, nao como produto ativo.

### Frontend

Atualizar:

- `products-screen.tsx`
- `products-api.ts`

Fluxos obrigatorios:

- listar ativos;
- listar inativos;
- editar produto;
- inativar produto;
- reativar produto;
- filtrar/buscar produto;
- feedback de erro de validacao.

### Testes

Backend:

- editar produto valido;
- bloquear duplicidade;
- inativar produto;
- reativar produto;
- filtro `status` funciona.

Frontend:

- abre modal/drawer de edicao;
- envia `PUT`;
- inativa e remove da lista ativa;
- lista inativos;
- reativa e volta para ativos.

## 10. Slice 4 - Usuarios reais e perfis

### Objetivo

Transformar a tela de usuarios em administracao real.

### Senior correction

Usuario real sem autorizacao por perfil vira so tela falsa com banco. Por isso este slice precisa incluir permissao minima.

### API sugerida

```http
GET /api/users
POST /api/users
PUT /api/users/{id}
PATCH /api/users/{id}/activate
PATCH /api/users/{id}/deactivate
PATCH /api/users/{id}/password
```

### Modelo minimo

- id
- nome
- email/login
- perfil: `Administrador` ou `Operador`
- status: ativo/inativo
- data de criacao
- ultimo acesso, se ja existir base para isso

### Regras

- Login/email unico.
- Senha armazenada com hash.
- Operador nao gerencia usuarios.
- Administrador gerencia usuarios.
- Usuario inativo nao faz login.
- Admin nao deve desativar a propria conta sem regra explicita.
- Reset de senha precisa fluxo claro.

### Frontend

Atualizar:

- `users-screen.tsx`
- criar `users-api.ts`

Fluxos:

- listar usuarios;
- criar usuario;
- editar nome/perfil/status;
- ativar/inativar;
- alterar senha ou resetar senha;
- mostrar erros de validacao.

### Testes

Backend:

- admin lista usuarios;
- operador recebe `403`;
- cria usuario com senha hash;
- login duplicado falha;
- inativo nao autentica.

Frontend:

- carrega lista real;
- cria usuario;
- mostra erro de duplicidade;
- ativa/inativa usuario.

## 11. Slice 5 - Configuracoes persistentes

### Objetivo

Fazer a tela de configuracoes salvar e carregar dados reais.

### Evitar excesso

Nao transformar configuracoes em modulo gigante. Persistir primeiro o que aparece na tela e tem efeito claro.

### API sugerida

```http
GET /api/settings
PUT /api/settings
```

### Dados minimos

- nome da empresa;
- CNPJ ou identificador, se a tela ja mostrar;
- email/telefone, se a tela ja mostrar;
- limite padrao de estoque baixo, se usado;
- flags de notificacao somente se forem realmente usadas;
- tema nao precisa ir para banco se for requisito global do sistema.

### Backend

Opcoes:

- tabela unica `SystemSettings`;
- tabela chave/valor tipada.

Preferencia:

- tabela unica se os campos sao poucos e conhecidos;
- chave/valor so se houver necessidade real de flexibilidade.

### Frontend

Atualizar:

- `settings-screen.tsx`
- criar `settings-api.ts`

Estados:

- loading;
- erro;
- salvar;
- sucesso;
- descartar alteracoes;
- reload mantendo valor salvo.

### Testes

Backend:

- retorna configuracao default quando nao existe registro;
- salva alteracoes;
- valida campos obrigatorios.

Frontend:

- carrega configuracoes;
- envia `PUT`;
- mostra sucesso;
- reload conserva valor.

## 12. Slice 6 - Relatorios finais

### Objetivo

Fechar relatorios reais para apresentacao.

### O que ja existe em trabalho local

- Filtro por periodo usando movimentacoes.
- Botao Gerar Relatorio.
- CSV real.

### O que falta endurecer

- Garantir que os numeros batem com dashboard/service.
- Garantir que filtro por periodo afeta cards, tabela e exportacao.
- Garantir estado vazio.
- Garantir erro de API.
- Definir se PDF entra agora ou fica como extra.

### API sugerida

```http
GET /api/reports/stock-movements?from=&to=&type=&productId=
GET /api/reports/stock-summary?from=&to=
GET /api/reports/low-stock
GET /api/reports/export.csv?from=&to=&type=&productId=
```

Se PDF for obrigatorio:

```http
GET /api/reports/export.pdf?from=&to=&type=&productId=
```

### Regras

- Exportacao deve usar os mesmos filtros da tela.
- CSV precisa cabecalho claro.
- Datas precisam ser consistentes.
- Periodo invalido deve dar erro visivel.
- Relatorio deve incluir produtos inativos quando o historico exigir.

### Frontend

Atualizar:

- `reports-screen.tsx`
- `stock-movements-api.ts`
- opcional: `reports-api.ts`

Fluxos:

- selecionar periodo;
- gerar relatorio;
- ver cards e tabela;
- exportar CSV;
- lidar com periodo sem dados;
- lidar com erro.

### Testes

Backend:

- periodo filtra corretamente;
- exportacao CSV respeita filtros;
- relatorio vazio ainda retorna arquivo valido;
- periodo invalido falha com mensagem clara.

Frontend:

- botao Gerar Relatorio chama API;
- exportar chama endpoint correto ou gera CSV real dos dados carregados;
- erro aparece na tela.

## 13. Slice 7 - Seguranca e auditoria minima

### Objetivo

Reduzir risco de sistema parecer demo insegura.

### Itens P1

- Autorizacao por perfil nas APIs administrativas.
- Validacao server-side em toda mutacao.
- Respostas de erro padronizadas.
- Protecao CSRF para mutacoes autenticadas por cookie, se cookie for o metodo oficial.
- Impedir usuario inativo de autenticar.

### Itens P2

- Auditoria de eventos:
  - produto criado/editado/inativado/reativado;
  - movimentacao registrada;
  - usuario criado/editado/inativado;
  - configuracao alterada.
- Tela ou export simples de auditoria, se houver tempo.
- Rate limit em login.

### Testes

- operador bloqueado em usuarios/configuracoes;
- admin autorizado;
- chamadas sem token/cookie bloqueadas;
- erros de validacao retornam formato previsivel.

## 14. Slice 8 - E2E, docs e demo

### Objetivo

Provar que o sistema funciona de ponta a ponta.

### Fluxos E2E minimos

1. Login.
2. Dashboard abre com dados reais.
3. Criar produto.
4. Editar produto.
5. Registrar entrada.
6. Registrar saida.
7. Ver historico.
8. Gerar relatorio com periodo.
9. Exportar CSV.
10. Inativar produto.
11. Listar inativos.
12. Reativar produto.
13. Criar usuario admin/operador.
14. Operador sem permissao administrativa recebe bloqueio.
15. Salvar configuracoes.
16. Recarregar e ver configuracoes persistidas.

### Documentacao final

Atualizar ou criar:

- README com como rodar backend e frontend.
- Documento de arquitetura: Next + API oficial, MVC historico.
- Documento de dashboard: como funciona e quais dados usa.
- Documento de relatorios: filtros e exportacao.
- Checklist de apresentacao.

### Comandos de demo

Backend:

```powershell
cd D:\Dev\Repos\SyncStock
dotnet run --launch-profile "http"
```

Frontend:

```powershell
cd D:\Dev\Repos\SyncStock\sync-stock-front
$env:SYNC_STOCK_API_ORIGIN="http://localhost:5019"
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Validacao:

```powershell
cd D:\Dev\Repos\SyncStock
dotnet test tests\SyncStock.Backend.Tests\SyncStock.Backend.Tests.csproj

cd D:\Dev\Repos\SyncStock\sync-stock-front
npm.cmd run test
npm.cmd run lint
npm.cmd run build
```

## 15. Definicao de pronto por slice

Um slice so esta pronto quando:

- API implementada, se existir backend no escopo.
- Front consome API real.
- Nao ha dados mockados no fluxo entregue.
- Loading, erro e estado vazio existem.
- Testes automatizados relevantes passam.
- Smoke manual foi executado.
- Documentacao afetada foi atualizada.
- Nenhum arquivo pessoal/gerado entrou por acidente.

## 16. Senior second pass

### Veredito

Plano aprovado com ajustes. A ordem acima e mais segura que atacar dashboard, usuarios, relatorios e tema ao mesmo tempo.

### Achados da revisao

#### P1 - Baseline antes de codar

O checkout ja tem alteracoes locais grandes. Comecar outra feature sem consolidar estado cria risco de misturar bugs. Slice 0 e obrigatorio.

Correcao aplicada:

- o plano comeca por baseline, testes e separacao de arquivos.

#### P1 - Tema vermelho nao pode ficar para depois

O tema vermelho e parte visivel da entrega. Se entrar so no final, graficos, badges e navegacao podem ficar inconsistentes.

Correcao aplicada:

- o tema virou Slice 1.

#### P1 - Dashboard e relatorios devem compartilhar origem

Se dashboard calcula de um jeito e relatorio de outro, a banca pode perceber divergencia nos numeros.

Correcao aplicada:

- foi exigido service/contrato comum para metricas.

#### P1 - Usuarios reais precisam permissao real

CRUD de usuario sem controle de perfil ainda parece prototipo.

Correcao aplicada:

- usuarios e perfis foram unidos no mesmo slice.

#### P2 - Configuracoes nao devem virar supermodulo

Persistir tudo sem necessidade aumenta risco.

Correcao aplicada:

- configuracoes persistem primeiro o que a tela mostra e o que tem efeito.

#### P2 - MVC antigo nao deve ser removido agora

Remover MVC antigo pode quebrar historico e aumentar risco perto da entrega.

Correcao aplicada:

- MVC fica preservado como historico, mas fora do fluxo oficial.

#### P2 - PDF so se for exigido

CSV ja resolve exportacao real com menos risco. PDF deve entrar se for requisito de apresentacao.

Correcao aplicada:

- CSV e P1; PDF fica condicional.

## 17. Backlog depois do funcional

Depois que os slices acima estiverem prontos:

- pagina de auditoria completa;
- dashboard com filtros avancados;
- exportacao PDF com layout formal;
- notificacoes reais de estoque baixo;
- recuperacao de senha;
- logs estruturados;
- deploy;
- CI completo.

## 18. Proxima acao recomendada

Executar Slice 0.

Checklist imediato:

```powershell
cd D:\Dev\Repos\SyncStock
git status --short --branch
dotnet test tests\SyncStock.Backend.Tests\SyncStock.Backend.Tests.csproj

cd D:\Dev\Repos\SyncStock\sync-stock-front
npm.cmd run test
npm.cmd run lint
npm.cmd run build
```

Depois disso, separar commits:

- API e testes backend.
- Front Next e testes frontend.
- Docs.
- Artefatos Word, se forem mantidos no repositorio.

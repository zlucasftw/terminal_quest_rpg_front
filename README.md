# Terminal Quest RPG — Frontend

Aplicação SPA construída com Angular para a camada de apresentação do Terminal Quest RPG. Ela entrega uma experiência inspirada em terminais retro, integra com a API do projeto e oferece recursos em tempo real para gerenciamento e condução de campanhas narrativas.

## Sumário
- [Terminal Quest RPG — Frontend](#terminal-quest-rpg--frontend)
  - [Sumário](#sumário)
  - [Visão Geral](#visão-geral)
  - [Principais Recursos](#principais-recursos)
  - [Arquitetura em Alto Nível](#arquitetura-em-alto-nível)
    - [Fluxo de Autenticação](#fluxo-de-autenticação)
  - [Pré-requisitos](#pré-requisitos)
  - [Configuração Rápida](#configuração-rápida)
  - [Scripts Disponíveis](#scripts-disponíveis)
  - [Configuração de Ambiente](#configuração-de-ambiente)
  - [Estrutura de Pastas Essencial](#estrutura-de-pastas-essencial)
  - [Qualidade e Testes](#qualidade-e-testes)
  - [Execução com Docker](#execução-com-docker)
  - [Boas Práticas de Desenvolvimento](#boas-práticas-de-desenvolvimento)
  - [Solução de Problemas](#solução-de-problemas)
  - [Referências Úteis](#referências-úteis)

## Visão Geral
- Framework principal: Angular 18.2 (TypeScript) com enfoque em componentes standalone e organização por features
- Estilização modular com Tailwind CSS e tema inspirado em terminais 8-bit
- Integração com a API do projeto via REST e WebSocket para ações de campanha em tempo real
- Empacotamento otimizado por meio de Docker multi-stage com NGINX para produção

## Principais Recursos
- Autenticação JWT com armazenamento seguro e atualização do contexto do usuário
- Dashboard com visão resumida de campanhas, personagens e estatísticas
- Fluxo completo de criação, edição e gerenciamento de personagens
- Interface de campanha com narrativa em tempo real, ações sugeridas e envio de comandos personalizados
- Histórico de aventuras e replays organizados por sessão
- Mecanismo de reconexão WebSocket e feedback visual de disponibilidade do servidor

## Arquitetura em Alto Nível
```mermaid
flowchart LR
    Usuário((Usuário)) -->|HTTP/HTTPS| SPA[Angular SPA]
    SPA -->|REST| API[Backend REST]
    SPA -->|WebSocket| WS[Gateway de Campanhas]
    API --> Servicos["Serviços de domínio<br/>(Autenticação, Personagens, Campanhas)"]
    WS --> Servicos
    SPA --> Storage[(LocalStorage)]
```

### Fluxo de Autenticação
```mermaid
sequenceDiagram
    participant U as Usuário
    participant FE as Frontend (Angular)
    participant API as Backend API
    U->>FE: Submete credenciais
    FE->>API: POST /auth/login
    API-->>FE: 200 OK + token + usuário
    FE->>FE: Persiste token e perfil no LocalStorage
    FE->>API: Requisições autenticadas (Authorization Bearer)
    API-->>FE: Dados protegidos
    FE-->>U: Interface autenticada
```

## Pré-requisitos
- Node.js 18 LTS ou superior
- npm (instalado com Node) ou outro gerenciador compatível
- Angular CLI (opcional, facilita comandos locais): `npm install -g @angular/cli`
- Docker 24+ (apenas se desejar gerar imagem/container)

## Configuração Rápida
1. **Instalar dependências**
   ```bash
   npm install
   ```
2. **Configurar endpoint da API (opcional)**
   - Ajuste `apiUrl` em `src/environments/environment.ts` para o backend desejado
   - Ajuste `apiUrl` em `src/environments/environment.prod.ts` para builds de produção
3. **Executar em desenvolvimento**
   ```bash
   npm start
   ```
   O servidor será disponibilizado em `http://localhost:4200` e exposto em todas as interfaces (`0.0.0.0`).

### Fluxo usando Angular CLI
1. **Instale o Angular CLI compatível com a versão 18.2 do projeto (se ainda não tiver)**
   ```bash
   npm install -g @angular/cli@18
   ```
2. **Confirme a versão instalada**
   ```bash
   ng version
   ```
   O campo `Angular` deve apontar para a linha principal 18.x.
3. **Suba o servidor de desenvolvimento via CLI**
   ```bash
   ng serve --host 0.0.0.0 --port 4200
   ```
   O aplicativo ficará acessível em `http://localhost:4200` com recarregamento ao vivo.

## Scripts Disponíveis
| Comando | Descrição |
| --- | --- |
| `npm start` | Servidor de desenvolvimento com recarregamento automático |
| `npm run build` | Build otimizada para distribuição (padrão Angular) |
| `npm run watch` | Build contínuo no modo desenvolvimento |
| `npm test` | Executa testes unitários com Karma + Chrome Headless |

> Dica: utilize `ng test --include` para rodar suites específicas e `ng extract-i18n` (via Angular CLI) caso precise gerar arquivos de tradução.

## Configuração de Ambiente
| Arquivo | Objetivo | Valores padrão |
| --- | --- | --- |
| `src/environments/environment.ts` | Ambiente de desenvolvimento | `apiUrl: http://localhost:8000/api` |
| `src/environments/environment.prod.ts` | Ambiente de produção | `apiUrl: https://your-backend-url.com` |

- Tokens JWT e dados do usuário são persistidos em LocalStorage (`auth_token`, `current_user`).
- O serviço `CampaignWebSocketService` converte `http(s)` do `apiUrl` em `ws(s)` e reaproveita o token JWT como query param.
- Consulte **API_GUIDE.md** na raiz para padrões de payload (REST/WebSocket) aceitos pelo backend.

## Estrutura de Pastas Essencial
```text
src/
├── app/
│   ├── core/                # Serviços singleton (autenticação, APIs, interceptors)
│   ├── shared/              # Componentes e utilidades reaproveitáveis
│   ├── features/
│   │   ├── auth/            # Login, cadastro e perfil
│   │   ├── dashboard/       # Painel principal
│   │   ├── characters/      # CRUD de personagens
│   │   ├── campaigns/       # UI narrativa + WebSocket
│   │   ├── history/         # Histórico de aventuras
│   │   └── landing/         # Tela inicial/marketing
│   ├── app.routes.ts        # Definição de rotas raiz
│   └── app.component.*      # Shell principal
├── assets/                  # Imagens, fontes e estilos globais
├── environments/            # Configuração por ambiente
└── styles.css               # Estilos globais bootstrap
```

## Qualidade e Testes
- **Unitários**: `npm test` usa Karma + Jasmine. Ajuste o arquivo `karma.conf.js` para navegadores adicionais se necessário.
- **Cobertura**: habilite o relatório com `ng test --code-coverage` (gera saída em `coverage/`).
- **Integração/WebSocket**: utilize mocks das chamadas em `CampaignWebSocketService` ou ferramentas como `websocket-mock-server` para validar comportamento.
- **Linting**: adicione `ng lint` ao workflow se desejar regras adicionais (não há script dedicado no `package.json`).

## Execução com Docker
O projeto oferece build multi-stage com NGINX otimizado para produção.

1. **Construir imagem local**
   ```bash
   docker build -t textual-rpg-frontend .
   ```
2. **Executar container**
   ```bash
   docker run -p 8080:80 textual-rpg-frontend
   ```
   - A aplicação será servida pelo NGINX em `http://localhost:8080`
   - O arquivo `nginx.conf` já adiciona cabeçalhos de segurança, gzip e roteamento SPA (`try_files`).
3. **Healthcheck**
   - O Dockerfile adiciona `HEALTHCHECK` consultando `http://localhost/` para monitorar a aplicação.

> Para uso com Docker Compose, garanta que o backend esteja acessível pelo mesmo host definido em `apiUrl` (ou sobrescreva via proxy reverso).

## Boas Práticas de Desenvolvimento
- Seguir o [Angular Style Guide](https://angular.io/guide/styleguide): use componentes standalone e organize por domínio/feature.
- Prefira `ChangeDetectionStrategy.OnPush` em componentes com dados observáveis para ganho de performance.
- Centralize chamadas HTTP em serviços do módulo `core` para reaproveitamento e testes isolados.
- Utilize RxJS (`BehaviorSubject`, `Observable`) conforme implementado nos serviços para manter estado consistente.
- Mantenha traduções e strings de interface em arquivos dedicados para facilitar localização futura.

## Solução de Problemas
- **Erro de conexão com API**: confirme `apiUrl`, CORS e disponibilidade do backend (`docker compose ps`, `curl`).
- **Falhas WebSocket**: verifique se o token JWT é válido e se o servidor aceita conexões `ws(s)` no endpoint `/campaign/{id}`.
- **Build quebrando por dependências**: limpe artefatos locais (`rm -rf node_modules .angular/cache && npm install`).
- **Chrome Headless indisponível**: instale `chromium`/`google-chrome` no seu SO ou configure `Karma` para usar `ChromeHeadlessCustom`.

## Referências Úteis
- Backend/API: consulte o arquivo `API_GUIDE.md` para contratos REST e WebSocket
- Tailwind CSS: `tailwind.config.js` documenta cores, tipografia e plugins utilizados
- Configuração do servidor: veja `Dockerfile` e `nginx.conf` para ajustes de deploy
- Guia Angular Oficial: <https://angular.io/docs>

---

> **Nota**: este repositório encontra-se sem commits históricos porque, devido a conflitos recorrentes durante migrações de versão do Angular, o frontend precisou ser recriado algumas vezes. O controle de versões será retomado a partir desta base estável em novos commits.

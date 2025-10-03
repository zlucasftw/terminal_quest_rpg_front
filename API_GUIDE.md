# Open RPG API – Guia de Consumo (Frontend)

Este documento descreve como o frontend deve consumir a API HTTP e o canal WebSocket do backend.

## Base
- URL base: `http://localhost:8000`
- Prefixo das rotas: `'/api'`
- Autenticação: JWT via header `Authorization: Bearer <token>` (exigido em todas as rotas, exceto signup/login)
- CORS habilitado para `http://localhost:4200`

---

## Autenticação

### POST /api/auth/signup
Cria um usuário e retorna token de acesso.

Body
```json
{
  "name": "string",
  "email": "string",
  "password": "string"
}
```
Resposta (200/201)
```json
{
  "message": "Usuário criado com sucesso.",
  "user": { /* dados do usuário */ },
  "token": "<JWT>"
}
```

### POST /api/auth/login
Autentica e retorna token de acesso.

Body
```json
{
  "email": "string",
  "password": "string"
}
```
Resposta (200)
```json
{
  "message": "Login realizado com sucesso.",
  "user": { /* dados do usuário */ },
  "token": "<JWT>"
}
```

### GET /api/auth/me
Retorna o usuário atual.

Headers: `Authorization: Bearer <token>`
Resposta (200): `UserResponseModel`

---

## Personagens

### GET /api/characters/
Lista personagens do usuário autenticado.

Headers: `Authorization: Bearer <token>`
Resposta (200): `CharacterResponseModel[]`

### POST /api/characters/
Cria personagem.

Headers: `Authorization: Bearer <token>`
Body (CharacterCreateModel)
```json
{
  "name": "string",
  "character_class": "string",
  "race": "string",
  "description": "string",
  "attributes": {
    "mutacao": 0,
    "sabedoria": 0,
    "resistencia": 0,
    "furia": 0,
    "agilidade": 0
  }
}
```
Resposta (201): `CharacterResponseModel`

### DELETE /api/characters/{character_id}
Apaga personagem do usuário.

Headers: `Authorization: Bearer <token>`
Resposta: 204

---

## Campanhas

### POST /api/campaign/
Cria campanha vinculada a um personagem.

Headers: `Authorization: Bearer <token>`
Body
```json
{
  "character_id": "string",
  "title": "string"
}
```
Resposta (201): `CampaignResponseModel`

### GET /api/campaign/
Lista campanhas do usuário.

Headers: `Authorization: Bearer <token>`
Resposta (200): `CampaignResponseModel[]`

### GET /api/campaign/{campaign_id}
Obtém detalhes da campanha.

Headers: `Authorization: Bearer <token>`
Resposta (200): `CampaignResponseModel`

### DELETE /api/campaign/{campaign_id}
Remove campanha do usuário.

Headers: `Authorization: Bearer <token>`
Resposta: 204

---

## Ações da Campanha (LLM)

### POST /api/campaign/{campaign_id}/action
Envia uma ação do jogador para o LLM e atualiza a campanha.

Headers: `Authorization: Bearer <token>`
Body (CampaignActionRequest)
```json
{
  "acao": "string",
  "tipo_acao": "string-opcional"
}
```
Resposta (200) – `CampaignInteractionResponseModel`
```json
{
  "id": "string",
  "campaign_id": "string",
  "user_id": "string",
  "acao": "string",
  "tipo_acao": "string|null",
  "narrativa": "string",
  "acoes_disponiveis": ["string", "..."] ,
  "estado_campanha": { /* objeto */ },
  "llm_response": { /* eco parseado do LLM */ },
  "created_at": "ISO-8601"
}
```
Efeito colateral: atualiza na campanha os campos `current_narrative`, `available_actions`, `current_state` e `updated_at`.

---

## Histórico da Campanha

### GET /api/history/{campaign_id}
Retorna as interações arquivadas da campanha do usuário.

Headers: `Authorization: Bearer <token>`
Resposta (200): `CampaignInteractionResponseModel[]`

---

## WebSocket da Campanha

URL: `ws://localhost:8000/api/campaign/{campaign_id}?token=<JWT>`

Cliente deve enviar a ação do jogador como JSON. Chaves aceitas:
- Ação: `"action"` ou `"acao"` ou `"player_action"`
- Tipo: `"action_type"` ou `"actionType"` ou `"tipoAcao"` (padrão: `"custom"`)

Exemplo de envio
```json
{ "acao": "Explorar o corredor", "tipoAcao": "explorar" }
```
Mensagens do servidor
```json
// Conexão
{ "type": "connection_status", "connected": true, "message": "..." }

// Status de processamento
{ "type": "processing", "processing": true }
{ "type": "processing", "processing": false }

// Atualização de narrativa
{
  "type": "narrative_update",
  "campaign_id": "string",
  "narrative": "string",
  "available_actions": ["string"],
  "character_state": { /* objeto */ },
  "llm_response": { /* objeto */ }
}

// Erro
{ "type": "error", "message": "string" }
```

---

## Shapes dos Modelos (resumo)

`CampaignResponseModel`
```json
{
  "id": "string",
  "user_id": "string",
  "character_id": "string",
  "title": "string",
  "current_state": { },
  "current_narrative": "",
  "available_actions": [],
  "created_at": "ISO-8601|null",
  "updated_at": "ISO-8601|null"
}
```

`CampaignInteractionResponseModel`
```json
{
  "id": "string",
  "campaign_id": "string",
  "user_id": "string",
  "acao": "string",
  "tipo_acao": "string|null",
  "narrativa": "string",
  "acoes_disponiveis": [],
  "estado_campanha": {},
  "llm_response": {},
  "created_at": "ISO-8601"
}
```

`CampaignActionRequest`
```json
{ "acao": "string", "tipo_acao": "string|null" }
```

---

## Exemplos (Frontend)

Fetch – Login
```ts
await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
}).then(r => r.json());
```

Fetch – Criar Campanha
```ts
await fetch('/api/campaign/', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({ character_id, title })
}).then(r => r.json());
```

Fetch – Enviar Ação para LLM
```ts
await fetch(`/api/campaign/${campaignId}/action`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({ acao: 'Abrir o portão', tipo_acao: 'interagir' })
}).then(r => r.json());
```

WebSocket – Campanha
```ts
const ws = new WebSocket(`ws://localhost:8000/api/campaign/${campaignId}?token=${token}`);

ws.onopen = () => console.log('WS aberto');
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  switch (msg.type) {
    case 'processing':
      // spinner on/off
      break;
    case 'narrative_update':
      // atualizar narrativa/ações/estado
      break;
    case 'error':
      // exibir erro
      break;
  }
};

ws.send(JSON.stringify({ acao: 'Explorar o corredor' }));
```

---

## Códigos de Status
- 200 OK, 201 Created, 204 No Content
- 401 Unauthorized (sem token/expirado), 403 Forbidden (não autorizado)
- 404 Not Found (recurso não encontrado)

## Observações
- As rotas vigentes utilizam prefixo `/api` (não `/api/v1`).
- Ao processar ações, o backend persiste a interação e atualiza o estado corrente da campanha.

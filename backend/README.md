# HomeTasks Backend

API inicial do MVP para tarefas familiares com Node.js, Express, PostgreSQL e JWT.

## Como rodar

1. Copie `.env.example` para `.env` e ajuste as variaveis.
2. Crie o banco e aplique o schema no PostgreSQL.
3. Instale dependencias e inicie o servidor.

```bash
createdb -U postgres hometasks
psql -U postgres -d hometasks -f ./sql/schema.sql
npm install
npm run dev
```

Build de producao:

```bash
npm run build
npm start
```

Servidor padrao: `http://localhost:3000`

## Endpoints iniciais

- `POST /api/auth/register` cria familia e usuario parent
- `POST /api/auth/login` autentica usuario
- `GET /api/families/me` dados da familia + membros
- `POST /api/families/me/members` cria membro na familia (parent)
- `POST /api/tasks` cria tarefa (parent)
- `GET /api/tasks` lista tarefas (child ve apenas as proprias)
- `PATCH /api/tasks/:id/complete` conclui tarefa (child apenas a propria)

## Exemplo de payloads

### Register

```json
{
  "name": "Mateus",
  "email": "mateus@example.com",
  "password": "123456"
}
```

### Criar membro

```json
{
  "name": "Filho 1",
  "email": "filho1@example.com",
  "password": "123456",
  "role": "child"
}
```

### Criar tarefa

```json
{
  "title": "Lavar a louca",
  "description": "Apos o almoco",
  "responsible_id": 2,
  "due_at": "2026-04-01T18:00:00"
}
```

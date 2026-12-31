# MegaBrawl: Guardiões da Cidade

Auto-battler tático no navegador: o jogador coleciona guardiões, monta o time, evolui e disputa a arena. Tem mapa, invocação, missões, loja e passe.

As regras rodam no servidor e o progresso fica salvo em banco de dados.

Next.js, React, TypeScript, PostgreSQL e Drizzle ORM.

## Como abrir

Precisa de um banco PostgreSQL local chamado `app_db`. Crie um arquivo `.env` com o endereço dele, igual ao que está em `drizzle.config.json`:

```
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
```

Depois:

```bash
npm install
npx drizzle-kit push
npm run dev
```

Abra `http://localhost:3000`.

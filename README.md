# Zap Infinite — Backend v2 (Railway)

Backend do Zap Infinite adaptado para Railway + PostgreSQL.

## Stack
- Node.js 18+ com ES Modules
- Express 4
- PostgreSQL (Railway)
- Baileys (WhatsApp Web)
- JWT + bcrypt (autenticação)

## Estrutura
```
zapinfinite-backend/
├── server.js               # Entrada principal
├── schema.sql              # Cole no SQL Editor do Railway
├── .env.example            # Variáveis de ambiente
└── src/
    ├── config/
    │   └── database.js     # Conexão PostgreSQL
    ├── middlewares/
    │   └── auth.js         # Validação JWT
    ├── routes/
    │   ├── auth.js         # Login e cadastro
    │   ├── whatsapp.js     # QR Code e envio
    │   ├── campaigns.js    # Campanhas
    │   └── contacts.js     # Contatos
    └── services/
        ├── whatsapp.js     # Lógica Baileys
        ├── campaign.js     # Fila de disparos
        └── contact.js      # CRUD contatos
```

## Passo a passo Railway

### 1. Criar tabelas no banco
- Abra o projeto no Railway
- Clique em **Postgres → Database → Data**
- Cole o conteúdo de `schema.sql` no editor
- Execute com **Ctrl+Enter**

### 2. Pegar a DATABASE_URL
- No Railway, clique em **Postgres → Variables**
- Copie o valor de **DATABASE_URL**

### 3. Subir o backend no Railway
- Clique em **+ New → GitHub Repo**
- Conecte seu repositório GitHub com os arquivos
- O Railway detecta Node.js automaticamente

### 4. Adicionar variáveis de ambiente
No Railway, vá em **Settings → Variables** e adicione:
```
DATABASE_URL=postgresql://... (copiado do passo 2)
JWT_SECRET=zapinfinite_chave_secreta_2025
FRONTEND_URL=http://instaspi.site
PORT=3000
```

### 5. Testar
Acesse: `https://seu-projeto.railway.app/health`

## Endpoints

### Auth
- POST `/api/auth/register` — Criar conta
- POST `/api/auth/login` — Login
- GET  `/api/auth/me` — Dados do usuário

### WhatsApp
- POST `/api/whatsapp/connect` — Iniciar sessão
- GET  `/api/whatsapp/qr` — Buscar QR Code
- GET  `/api/whatsapp/status` — Status da conexão
- POST `/api/whatsapp/send` — Enviar mensagem

### Campanhas
- GET  `/api/campaigns` — Listar
- POST `/api/campaigns` — Criar
- POST `/api/campaigns/:id/start` — Iniciar disparo
- POST `/api/campaigns/:id/pause` — Pausar

### Contatos
- GET  `/api/contacts` — Listar
- POST `/api/contacts` — Adicionar
- POST `/api/contacts/import` — Importar CSV
- GET  `/api/contacts/lists` — Listar grupos

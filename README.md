# NORYXEN — Central de Automações e Sistemas

> **Tecnologia que simplifica. Inteligência que transforma.**  
> Domínio principal: `noryxen.store`

Plataforma corporativa completa para publicação e gerenciamento de automações Windows (`.exe`), sistemas web e soluções operacionais, com painel administrativo protegido e persistência em MySQL.

---

## Estrutura do Projeto

```text
/
├── frontend/                  # Aplicação React + TypeScript + Tailwind
│   ├── components/
│   │   ├── admin/             # Autenticação, painel administrativo e gerenciador de instaladores
│   │   ├── common/            # Logotipo original NORYXEN e renderizador de ícones
│   │   └── public/            # Portal público, Hero, indicadores dinâmicos, cards e histórico
│   ├── services/              # Cliente REST API tipado
│   ├── types/                 # Interfaces TypeScript
│   └── App.tsx
├── backend/                   # API REST Node.js + Express
│   ├── config/db.ts           # Pool MySQL (Hostinger) com fallback SQLite local em dev
│   ├── controllers/           # Regras de negócio (auth, soluções, categorias, instaladores)
│   ├── middleware/auth.ts     # Hash scrypt, tokens HMAC-SHA256 e proteção de rotas
│   ├── routes/                # Rotas públicas, auth e administrativas
│   ├── utils/security.ts      # Sanitização de URLs, slugs e validação de entradas
│   └── app.ts                 # Aplicação Express e servidor estático seguro de /downloads
├── database/
│   ├── schema.sql               # Estrutura MySQL (admins, categories, solutions, installers, version_history)
│   └── seed.sql                 # Categorias e soluções iniciais (ROBOLOEC, ROBOFROTA, ROBOSGPD, etc.)
├── scripts/
│   └── migrate-sqlite-to-mysql.ts # Validação (--dry-run), exportação SQL e migração SQLite -> MySQL
├── docs/
│   └── DEPLOY_HOSTINGER.md      # Guia completo de publicação no GitHub e Hostinger Business
├── public/downloads/            # Diretório para upload dos instaladores .exe na Hostinger
├── server.ts                    # Ponto de entrada unificado (Express + Vite em dev / dist em produção)
├── .env.example                 # Modelo de variáveis de ambiente
└── package.json
```

---

## Configuração do Banco de Dados (MySQL na Hostinger)

1. No hPanel da Hostinger, acesse **Bancos de Dados MySQL** e crie o banco (ex.: `u123456_noryxen`) e um usuário com privilégios completos.
2. Abra o **phpMyAdmin** e importe, nesta ordem:
   - `database/schema.sql`
   - `database/seed.sql` *(ou utilize o script de migração a partir do SQLite local)*
3. O servidor também executa verificação idempotente das tabelas na inicialização caso o banco esteja vazio.

---

## Modo de Desenvolvimento vs Produção (Hostinger Business)

- **Desenvolvimento / Prévia (sem MySQL)**: Quando `DB_MODE=local` ou quando `NODE_ENV` não está em `production`, o backend **não tenta conectar ao MySQL da Hostinger**. Ele inicializa automaticamente um banco SQLite local em `.data/noryxen.db` com os dados demonstrativos iniciais (`backend/config/seedData.ts`), mantendo todas as consultas parametrizadas, autenticação administrativa e operações CRUD funcionais.
- **Produção (Hostinger Business)**: Configure `NODE_ENV=production`, `DB_MODE=mysql` e preencha `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` e `DB_NAME`.

Copie `.env.example` para `.env` na raiz do servidor (ou configure no painel Node.js da Hostinger):

```env
PORT=3000
NODE_ENV=production
APP_URL=https://noryxen.store
ALLOWED_ORIGIN=https://noryxen.store,https://www.noryxen.store

DB_MODE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=seu_usuario_mysql
DB_PASSWORD=sua_senha_mysql
DB_NAME=seu_banco_mysql

# Opcional: define acesso administrativo inicial via ambiente
ADMIN_BOOTSTRAP_EMAIL=
ADMIN_BOOTSTRAP_PASSWORD=
```

> **Primeiro acesso administrativo**: Caso `ADMIN_BOOTSTRAP_*` não esteja definido e ainda não exista administrador no banco, ao acessar `/admin` a plataforma exibirá o formulário único de cadastro do primeiro administrador (com senha protegida por `scrypt`). Após o cadastro inicial, essa tela é bloqueada permanentemente.

---

## Scripts de Desenvolvimento, Migração e Produção

- **Instalar dependências**:
  ```bash
  npm install
  ```
- **Ambiente de desenvolvimento**:
  ```bash
  npm run dev
  ```
- **Validar dados SQLite antes da migração**:
  ```bash
  npm run db:migrate:check
  ```
- **Migrar SQLite -> MySQL (com `.env` MySQL configurado)**:
  ```bash
  npm run db:migrate:mysql
  ```
- **Build de produção (Frontend)**:
  ```bash
  npm run build
  ```
- **Iniciar em produção (Hostinger Node.js 22+)**:
  ```bash
  npm start
  ```
  *(Caso o ambiente utilize Node.js 20, utilize `npm run start:tsx` como comando de inicialização).*

---

## Distribuição de Instaladores Windows (.exe)

Os executáveis não são armazenados no banco de dados. Para publicar um novo instalador:

1. Envie o arquivo `.exe` para `public/downloads/` via Gerenciador de Arquivos ou FTP/SFTP na Hostinger.
2. Acesse `/admin` -> **Instaladores EXE** (ou **Soluções -> Versões**).
3. Cadastre o nome do arquivo, versão, tamanho, data, notas de atualização e informe a URL pública (ex.: `/downloads/ROBOLOEC_Setup_1.4.2.exe` ou `https://noryxen.store/downloads/ROBOLOEC_Setup_1.4.2.exe`).

Consulte o guia completo passo a passo em [`docs/DEPLOY_HOSTINGER.md`](docs/DEPLOY_HOSTINGER.md).

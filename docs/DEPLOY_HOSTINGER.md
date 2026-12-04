# Guia de Implantação — NORYXEN (Hostinger Business & GitHub)

Este documento descreve o fluxo completo para versionar a plataforma **NORYXEN** no repositório privado `noryxen-platform` e implantá-la de forma independente na **Hostinger Business** (Node.js + MySQL), mantendo o domínio principal `noryxen.store`.

> **Importante:** Este projeto não depende de Google AI Studio, Cloud Run, Firebase, Supabase ou serviços externos para operar em produção.

---

## 1. Preparação do Repositório Privado no GitHub (`noryxen-platform`)

O arquivo `.gitignore` já está configurado para impedir o envio acidental de segredos, bancos locais, builds e binários `.exe`:

- **Ignorados no Git:** `.env*` (exceto `.env.example`), `.data/`, `node_modules/`, `dist/`, `*.local.sql`, `public/downloads/*.exe`, `*.msi`, `*.zip`.
- **Versionados no Git:** código-fonte (`frontend/`, `backend/`, `src/`, `server.ts`), scripts SQL (`database/schema.sql`, `database/seed.sql`), script de migração (`scripts/migrate-sqlite-to-mysql.ts`), pasta `public/downloads/.gitkeep` e documentação.

### Comandos para envio inicial

```bash
git init
git add .
git status
git commit -m "chore: prepara plataforma NORYXEN para produção na Hostinger"
git branch -M main
git remote add origin git@github.com:SEU-USUARIO/noryxen-platform.git
git push -u origin main
```

Antes do `git commit`, confirme em `git status` que nenhum arquivo `.env` ou `.data/noryxen.db` aparece listado.

---

## 2. Banco de Dados MySQL na Hostinger Business

### Etapa 2.1 — Criar o banco no hPanel
1. Acesse o **hPanel da Hostinger** -> **Bancos de Dados** -> **Gerenciamento**.
2. Crie um banco MySQL (ex.: `u123456789_noryxen`), um usuário e uma senha forte.
3. Anote:
   - `DB_HOST` (na Hostinger, geralmente `localhost` para aplicações hospedadas no mesmo servidor ou o IP/host indicado no painel MySQL)
   - `DB_PORT` (`3306`)
   - `DB_NAME`
   - `DB_USER`
   - `DB_PASSWORD`

### Etapa 2.2 — Criar tabelas e índices
1. Abra o **phpMyAdmin** referente ao banco criado.
2. Importe o arquivo `database/schema.sql`.
   - Ele cria as tabelas `admins`, `categories`, `solutions`, `installers` e `version_history` com `InnoDB`, `utf8mb4_unicode_ci`, chaves estrangeiras e índices otimizados.
   - O arquivo não executa `CREATE DATABASE` nem `USE`, evitando erros de permissão no phpMyAdmin compartilhado da Hostinger.

### Etapa 2.3 — Migração dos dados do SQLite local para o MySQL

Para preservar integralmente as 5 soluções já cadastradas (`ROBOLOEC`, `ROBOFROTA`, `ROBOSGPD`, `CONTROLE DE OBJETOS RECONDICIONADOS`, `CONTROLE DE REFUGO`) e quaisquer alterações feitas no banco local `.data/noryxen.db`:

#### Opção A — Exportação de arquivo `.sql` para importar no phpMyAdmin (sem acesso SSH)
No ambiente local onde está o arquivo `.data/noryxen.db`:
```bash
node scripts/migrate-sqlite-to-mysql.ts --dry-run
node scripts/migrate-sqlite-to-mysql.ts --export-sql noryxen-dados.local.sql
```
Em seguida, importe `noryxen-dados.local.sql` pelo **phpMyAdmin** após o `database/schema.sql`.

#### Opção B — Migração direta via CLI (SSH na Hostinger ou acesso remoto MySQL)
Com o `.env` apontando para o MySQL da Hostinger (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`):
```bash
npm run db:migrate:check
npm run db:migrate:mysql
```
O script executa em transação atômica (`START TRANSACTION` / `COMMIT`), é idempotente (`ON DUPLICATE KEY UPDATE`), mantém os IDs originais e **não modifica nem apaga** `.data/noryxen.db`.

#### Opção C — Carga inicial limpa
Caso esteja subindo um ambiente novo sem customizações locais, basta importar `database/seed.sql` no phpMyAdmin após `database/schema.sql`.

---

## 3. Variáveis de Ambiente em Produção

Crie o arquivo `.env` na raiz da aplicação na Hostinger (ou cadastre diretamente nas variáveis do aplicativo Node.js no hPanel), utilizando `.env.example` como base:

```env
PORT=3000
NODE_ENV=production
APP_URL=https://noryxen.store
ALLOWED_ORIGIN=https://noryxen.store,https://www.noryxen.store

DB_MODE=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=u123456789_noryxen_user
DB_PASSWORD=SUA_SENHA_MYSQL_SEGURA
DB_NAME=u123456789_noryxen

# Opcional: define administrador inicial por ambiente
ADMIN_BOOTSTRAP_EMAIL=
ADMIN_BOOTSTRAP_PASSWORD=
```

> **Importante sobre `DB_HOST` na Hostinger (Node.js 22.x):**
> - **Na própria Hostinger:** utilize `DB_HOST=127.0.0.1` (IPv4 local). Usar `localhost` pode resolver para IPv6 `::1`, e usar o hostname externo (`srvXXX.hstgr.io`) pode conectar via IPv6 público do nó (ex.: `2a02:4780:...`), gerando `Access denied for user ...@'2a02:4780:...'`.
> - **Caso a aplicação e o banco estejam em nós distintos (ou `127.0.0.1` retorne `ECONNREFUSED`):** mantenha o hostname `srvXXX.hstgr.io` e adicione o endereço IPv6/IPv4 exibido no erro (ou `%`) em **hPanel → Bancos de Dados → MySQL Remoto** para o banco correspondente.
> - **Dica de produção:** Para manter sessões administrativas válidas mesmo após reinicializações do processo Node.js na Hostinger, você também pode definir uma chave longa aleatória em `SESSION_SECRET` no painel de variáveis de ambiente da Hostinger (mínimo 32 caracteres). Caso não seja informada, o backend gera automaticamente uma chave segura em memória a cada inicialização.

---

## 4. Instalação, Build e Inicialização (Node.js na Hostinger)

No painel **Websites -> Gerenciar -> Aplicativo Node.js / Implantações -> Editar configurações de compilação** da Hostinger:

1. **Versão do Node.js:** Selecione **Node.js 22.x** (ou **20.x**).
2. **Arquivo de entrada (Entry file):** `server.js` *(definido em `"main": "server.js"` no `package.json`; arquivo CommonJS nativo que carrega dinamicamente o servidor ESM `dist-server/server.mjs`, compatível com `require()` do LiteSpeed sem `ERR_REQUIRE_ASYNC_MODULE`)*.
3. **Comando de compilação (Build command):**
   ```bash
   npm run build
   ```
   - `npm run build` compila o frontend React em `dist/` e gera o servidor ESM em `dist-server/server.mjs`.
4. **Comando de inicialização (Start command):**
   ```bash
   npm run start:hostinger
   ```
   *(ou `node server.js`).*
5. **Instalação de dependências:**
   ```bash
   npm install
   ```
   *(A versão do `esbuild` já está alinhada com o `vite`, eliminando erros `ERESOLVE` sem precisar de `--legacy-peer-deps`.)*

### Validação pós-deploy
Após iniciar a aplicação, verifique:
- `GET https://noryxen.store/api/health` -> deve retornar JSON com `"status": "ok"`, `"mode": "production-mysql"` e `"database": "mysql"`.
- `GET https://noryxen.store/` -> portal público carregado com as 5 soluções iniciais.
- `GET https://noryxen.store/admin` -> se nenhum administrador estiver cadastrado no MySQL e `ADMIN_BOOTSTRAP_*` estiver vazio, será exibido o formulário único de cadastro do primeiro administrador; após o cadastro, a rota fica bloqueada e exige login com senha verificada via `scrypt`.

---

## 5. Armazenamento e Distribuição de Instaladores `.exe`

Os arquivos executáveis **não são gravados no banco de dados**.

1. Envie os instaladores `.exe` via **Gerenciador de Arquivos** ou **SFTP** da Hostinger para o diretório:
   ```text
   public/downloads/
   ```
   Exemplo: `public/downloads/ROBOLOEC_Setup_1.4.2.exe`.
2. O backend serve `/downloads/*` diretamente de `public/downloads/` com bloqueio contra travessia de diretórios (`..`), bloqueio de arquivos ocultos (`.gitkeep`, `.env`) e `res.download()` nativo.
3. No painel `/admin` -> **Instaladores EXE** (ou ao editar a solução), cadastre:
   - Nome do arquivo (ex.: `ROBOLOEC_Setup_1.4.2.exe`)
   - Versão (ex.: `1.4.2`)
   - Tamanho (ex.: `42.8 MB`)
   - Data de atualização (`AAAA-MM-DD`)
   - URL pública: `/downloads/ROBOLOEC_Setup_1.4.2.exe` (ou `https://noryxen.store/downloads/ROBOLOEC_Setup_1.4.2.exe`)
   - Notas da atualização e hash SHA-256 opcional.
4. Ao publicar novas versões ou fazer novo build (`npm run build`), os arquivos dentro de `public/downloads/` fora do Git permanecem no servidor se você mantiver a pasta `public/downloads/` persistente entre deploys.

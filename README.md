# react-express-practice

本を管理するシステムの練習用リポジトリ。仕様は [docs/spec.md](docs/spec.md) を参照。

- `web/`: React (TypeScript) + Vite
- `api/`: Express (TypeScript)
- Node.js 22 / PostgreSQL

## セットアップ

### PostgreSQL

```bash
createdb books
psql books < api/db/schema.sql
```

### API サーバー

```bash
cd api
cp .env.example .env
npm install
npm run dev
```

`http://localhost:3001` で起動する。

### Web サーバー

```bash
cd web
npm install
npm run dev
```

`http://localhost:5173` で起動する（`/api` へのリクエストは API サーバーにプロキシされる）。

## API テスト

```bash
cd api
npm run test
```

pg-mem によるインメモリDBを使い、実際のPostgreSQLなしで `test/login_logout_health.test.ts` / `test/users.test.ts` / `test/books.test.ts` を実行する。

## Lint

```bash
cd api  # または web
npm run lint
```

ESLint（flat config）を使用。`.github/workflows/lint.yml` により、`feature/*` ブランチへのpush、および `main` ブランチへのプルリクエスト時に `api/` と `web/` それぞれで自動実行される。

## ログイン用ユーザーの作成例

### パスワードのハッシュ値を計算する

`api/` の依存関係に含まれる bcrypt を使ってハッシュ値を計算する。

```bash
cd api
node -e "require('bcrypt').hash('好きなパスワード', 10).then(console.log)"
```

### psql に接続する

`api/.env` の `DATABASE_URL`（デフォルトは `postgres://postgres:postgres@localhost:5432/books`）に対して接続する。

```bash
psql postgres://postgres:postgres@localhost:5432/books
```

### ユーザーを登録する

```sql
INSERT INTO users (email, password_hash)
VALUES ('test@example.com', '<上で計算したハッシュ値>');
```

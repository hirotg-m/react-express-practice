# API仕様

ベースURL: `/api`

認証が必要なエンドポイントは、`Authorization: Bearer <jwt>` ヘッダーが必須。

## 認証

### `POST /api/login`

ログインし、JWTを発行する。

リクエスト body:

```json
{
  "email": "test@example.com",
  "password": "password"
}
```

レスポンス (200):

```json
{
  "token": "<jwt>"
}
```

エラー:

- `400` — email または password 未指定
- `401` — メールアドレスまたはパスワードが不正

### `POST /api/logout`

要認証。トークンを無効化する処理はなく、成功時は `204 No Content`。

## 書籍 (`/api/books`)

全エンドポイントで要認証。

| メソッド | パス | 説明 |
| --- | --- | --- |
| GET | `/api/books` | 一覧取得 |
| GET | `/api/books/:id` | 単一取得 |
| POST | `/api/books` | 登録 |
| PUT | `/api/books/:id` | 更新 |
| DELETE | `/api/books/:id` | 削除 |

書籍オブジェクト:

```json
{
  "id": 1,
  "title": "タイトル",
  "author": "著者名",
  "publisher": "出版社",
  "published_date": "2024-01-01",
  "isbn13": "9781234567890"
}
```

`POST` / `PUT` のリクエスト body（camelCase）:

```json
{
  "title": "タイトル",
  "author": "著者名",
  "publisher": "出版社",
  "publishedDate": "2024-01-01",
  "isbn13": "9781234567890"
}
```

- `title` は必須。それ以外は任意。
- `POST` 成功時は `201`、レコードを返す。
- `PUT` / `GET` / `DELETE` で対象が存在しない場合は `404`。
- `DELETE` 成功時は `204`。

## ユーザー (`/api/users`)

全エンドポイントで要認証。

| メソッド | パス | 説明 |
| --- | --- | --- |
| GET | `/api/users` | 一覧取得 |
| GET | `/api/users/:id` | 単一取得 |
| POST | `/api/users` | 作成 |
| PUT | `/api/users/:id` | 更新 |
| DELETE | `/api/users/:id` | 削除 |

ユーザーオブジェクト（`password_hash` は含まない）:

```json
{
  "id": 1,
  "email": "test@example.com",
  "created_at": "2024-01-01T00:00:00.000Z",
  "updated_at": "2024-01-01T00:00:00.000Z"
}
```

`POST` リクエスト body:

```json
{
  "email": "test@example.com",
  "password": "password"
}
```

- `email`, `password` は必須。`password` はサーバー側でbcryptハッシュ化して保存。
- `email` が重複する場合は `409`。

`PUT` リクエスト body（部分更新。`email`, `password` はどちらも任意だが、少なくとも一方が必須）:

```json
{
  "email": "test@example.com",
  "password": "password"
}
```

- `email`, `password` のいずれも未指定の場合は `400`。
- `password` を指定した場合のみ、サーバー側でbcryptハッシュ化して更新（パスワード変更）。
- 対象が存在しない場合は `404`。`email` が他ユーザーと重複する場合は `409`。

`DELETE` 成功時は `204`。対象が存在しない場合は `404`。

## ヘルスチェック

### `GET /api/health`

認証不要。

レスポンス (200):

```json
{
  "status": "ok"
}
```

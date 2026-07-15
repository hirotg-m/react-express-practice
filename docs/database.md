# データベース仕様

- DBMS: PostgreSQL
- スキーマ定義: [`api/db/schema.sql`](../api/db/schema.sql)

## ER概要

```
users               books
----                ----
id (PK)             id (PK)
email                title
password_hash        author
created_at           publisher
updated_at            published_date
                      isbn13
                      created_at
                      updated_at
```

`users` と `books` の間に外部キー等の直接的な関連はない。

## users

ログイン認証に使用するユーザー情報。

| カラム | 型 | 制約 | 説明 |
| --- | --- | --- | --- |
| id | SERIAL | PRIMARY KEY | ユーザーID |
| email | TEXT | NOT NULL, UNIQUE | メールアドレス（ログインID） |
| password_hash | TEXT | NOT NULL | bcryptでハッシュ化したパスワード |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | 作成日時 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | 更新日時（email/password更新時に都度セット） |

## books

管理対象の書籍情報。

| カラム | 型 | 制約 | 説明 |
| --- | --- | --- | --- |
| id | SERIAL | PRIMARY KEY | 書籍ID |
| title | TEXT | NOT NULL | タイトル（必須） |
| author | TEXT | | 著者名 |
| publisher | TEXT | | 出版社 |
| published_date | DATE | | 発売日 |
| isbn13 | TEXT | | ISBN-13 |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | 作成日時 |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() | 更新日時（更新時に都度セット） |

## セットアップ

```bash
createdb books
psql books < api/db/schema.sql
```

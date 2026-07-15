import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";

export const booksRouter = Router();

booksRouter.use(requireAuth);

interface BookInput {
  title?: string;
  author?: string;
  publisher?: string;
  publishedDate?: string;
  isbn13?: string;
}

booksRouter.get("/", async (_req, res) => {
  const result = await pool.query(
    "SELECT id, title, author, publisher, published_date, isbn13 FROM books ORDER BY id",
  );
  res.json(result.rows);
});

booksRouter.get("/:id", async (req, res) => {
  const result = await pool.query(
    "SELECT id, title, author, publisher, published_date, isbn13 FROM books WHERE id = $1",
    [req.params.id],
  );
  const book = result.rows[0];

  if (!book) {
    return res.status(404).json({ error: "書籍が見つかりません" });
  }

  res.json(book);
});

booksRouter.post("/", async (req, res) => {
  const { title, author, publisher, publishedDate, isbn13 } = req.body as BookInput;

  if (!title) {
    return res.status(400).json({ error: "タイトルは必須です" });
  }

  const result = await pool.query(
    `INSERT INTO books (title, author, publisher, published_date, isbn13)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, title, author, publisher, published_date, isbn13`,
    [title, author ?? null, publisher ?? null, publishedDate ?? null, isbn13 ?? null],
  );

  res.status(201).json(result.rows[0]);
});

booksRouter.put("/:id", async (req, res) => {
  const { title, author, publisher, publishedDate, isbn13 } = req.body as BookInput;

  if (!title) {
    return res.status(400).json({ error: "タイトルは必須です" });
  }

  const result = await pool.query(
    `UPDATE books
     SET title = $1, author = $2, publisher = $3, published_date = $4, isbn13 = $5, updated_at = now()
     WHERE id = $6
     RETURNING id, title, author, publisher, published_date, isbn13`,
    [title, author ?? null, publisher ?? null, publishedDate ?? null, isbn13 ?? null, req.params.id],
  );
  const book = result.rows[0];

  if (!book) {
    return res.status(404).json({ error: "書籍が見つかりません" });
  }

  res.json(book);
});

booksRouter.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM books WHERE id = $1", [req.params.id]);

  if (result.rowCount === 0) {
    return res.status(404).json({ error: "書籍が見つかりません" });
  }

  res.status(204).send();
});

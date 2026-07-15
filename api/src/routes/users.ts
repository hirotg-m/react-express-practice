import bcrypt from "bcrypt";
import { Router } from "express";
import { pool } from "../db/pool.js";
import { requireAuth } from "../middleware/auth.js";

export const usersRouter = Router();

usersRouter.use(requireAuth);

const SALT_ROUNDS = 10;

interface UserInput {
  email?: string;
  password?: string;
}

usersRouter.get("/", async (_req, res) => {
  const result = await pool.query("SELECT id, email, created_at, updated_at FROM users ORDER BY id");
  res.json(result.rows);
});

usersRouter.get("/:id", async (req, res) => {
  const result = await pool.query(
    "SELECT id, email, created_at, updated_at FROM users WHERE id = $1",
    [req.params.id],
  );
  const user = result.rows[0];

  if (!user) {
    return res.status(404).json({ error: "ユーザーが見つかりません" });
  }

  res.json(user);
});

usersRouter.post("/", async (req, res) => {
  const { email, password } = req.body as UserInput;

  if (!email || !password) {
    return res.status(400).json({ error: "メールアドレスとパスワードは必須です" });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, created_at, updated_at`,
      [email, passwordHash],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: "このメールアドレスは既に登録されています" });
    }
    throw err;
  }
});

usersRouter.put("/:id", async (req, res) => {
  const { email, password } = req.body as UserInput;

  if (!email && !password) {
    return res.status(400).json({ error: "メールアドレスまたはパスワードを指定してください" });
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (email) {
    values.push(email);
    fields.push(`email = $${values.length}`);
  }
  if (password) {
    values.push(await bcrypt.hash(password, SALT_ROUNDS));
    fields.push(`password_hash = $${values.length}`);
  }
  fields.push("updated_at = now()");
  values.push(req.params.id);

  try {
    const result = await pool.query(
      `UPDATE users SET ${fields.join(", ")} WHERE id = $${values.length}
       RETURNING id, email, created_at, updated_at`,
      values,
    );
    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }

    res.json(user);
  } catch (err) {
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: "このメールアドレスは既に登録されています" });
    }
    throw err;
  }
});

usersRouter.delete("/:id", async (req, res) => {
  const result = await pool.query("DELETE FROM users WHERE id = $1", [req.params.id]);

  if (result.rowCount === 0) {
    return res.status(404).json({ error: "ユーザーが見つかりません" });
  }

  res.status(204).send();
});

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";
}

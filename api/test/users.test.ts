import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { pool } from "../src/db/pool.js";

vi.mock("../src/db/pool.js", async () => {
  const { createTestPool } = await import("./helpers/createTestPool.js");
  return { pool: createTestPool() };
});

function authHeader() {
  const token = jwt.sign({ userId: 1, email: "tester@example.com" }, process.env.JWT_SECRET!);
  return { Authorization: `Bearer ${token}` };
}

beforeEach(async () => {
  await pool.query("DELETE FROM users");
});

describe("GET /api/users", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/users");

    expect(res.status).toBe(401);
  });

  it("lists users without password_hash", async () => {
    await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "list@example.com", password: "password" });

    const res = await request(app).get("/api/users").set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ email: "list@example.com" });
    expect(res.body[0].password_hash).toBeUndefined();
  });
});

describe("GET /api/users/:id", () => {
  it("returns 404 for an unknown id", async () => {
    const res = await request(app).get("/api/users/999").set(authHeader());

    expect(res.status).toBe(404);
  });

  it("returns the requested user", async () => {
    const created = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "get@example.com", password: "password" });

    const res = await request(app).get(`/api/users/${created.body.id}`).set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("get@example.com");
  });
});

describe("POST /api/users", () => {
  it("returns 400 when email or password is missing", async () => {
    const res = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "no-password@example.com" });

    expect(res.status).toBe(400);
  });

  it("creates a user and hashes the password", async () => {
    const res = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "create@example.com", password: "password" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: "create@example.com" });
    expect(res.body.password_hash).toBeUndefined();

    const row = await pool.query("SELECT password_hash FROM users WHERE id = $1", [res.body.id]);
    expect(await bcrypt.compare("password", row.rows[0].password_hash)).toBe(true);
  });

  it("returns 409 for a duplicate email", async () => {
    await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "duplicate@example.com", password: "password" });

    const res = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "duplicate@example.com", password: "password" });

    expect(res.status).toBe(409);
  });
});

describe("PUT /api/users/:id", () => {
  it("returns 400 when neither email nor password is given", async () => {
    const created = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "update@example.com", password: "password" });

    const res = await request(app).put(`/api/users/${created.body.id}`).set(authHeader()).send({});

    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app)
      .put("/api/users/999")
      .set(authHeader())
      .send({ email: "unknown@example.com" });

    expect(res.status).toBe(404);
  });

  it("updates only the email", async () => {
    const created = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "before@example.com", password: "password" });

    const res = await request(app)
      .put(`/api/users/${created.body.id}`)
      .set(authHeader())
      .send({ email: "after@example.com" });

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("after@example.com");
  });

  it("updates only the password", async () => {
    const created = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "password-change@example.com", password: "old-password" });

    const res = await request(app)
      .put(`/api/users/${created.body.id}`)
      .set(authHeader())
      .send({ password: "new-password" });

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("password-change@example.com");

    const row = await pool.query("SELECT password_hash FROM users WHERE id = $1", [
      created.body.id,
    ]);
    expect(await bcrypt.compare("new-password", row.rows[0].password_hash)).toBe(true);
  });

  it("returns 409 when the email is already used by another user", async () => {
    await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "taken@example.com", password: "password" });
    const created = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "other@example.com", password: "password" });

    const res = await request(app)
      .put(`/api/users/${created.body.id}`)
      .set(authHeader())
      .send({ email: "taken@example.com" });

    expect(res.status).toBe(409);
  });
});

describe("DELETE /api/users/:id", () => {
  it("returns 404 for an unknown id", async () => {
    const res = await request(app).delete("/api/users/999").set(authHeader());

    expect(res.status).toBe(404);
  });

  it("deletes the user", async () => {
    const created = await request(app)
      .post("/api/users")
      .set(authHeader())
      .send({ email: "delete@example.com", password: "password" });

    const res = await request(app).delete(`/api/users/${created.body.id}`).set(authHeader());

    expect(res.status).toBe(204);

    const getRes = await request(app).get(`/api/users/${created.body.id}`).set(authHeader());
    expect(getRes.status).toBe(404);
  });
});

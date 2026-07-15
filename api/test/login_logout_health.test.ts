import bcrypt from "bcrypt";
import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { pool } from "../src/db/pool.js";

vi.mock("../src/db/pool.js", async () => {
  const { createTestPool } = await import("./helpers/createTestPool.js");
  return { pool: createTestPool() };
});

describe("GET /api/health", () => {
  it("returns ok without authentication", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("POST /api/login", () => {
  it("returns 400 when email or password is missing", async () => {
    const res = await request(app).post("/api/login").send({ email: "a@example.com" });

    expect(res.status).toBe(400);
  });

  it("returns 401 for an unknown email", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ email: "unknown@example.com", password: "password" });

    expect(res.status).toBe(401);
  });

  it("returns 401 for a wrong password", async () => {
    await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", [
      "wrong-password@example.com",
      await bcrypt.hash("correct-password", 10),
    ]);

    const res = await request(app)
      .post("/api/login")
      .send({ email: "wrong-password@example.com", password: "incorrect-password" });

    expect(res.status).toBe(401);
  });

  it("returns a jwt token for valid credentials", async () => {
    await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", [
      "login@example.com",
      await bcrypt.hash("password", 10),
    ]);

    const res = await request(app)
      .post("/api/login")
      .send({ email: "login@example.com", password: "password" });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe("string");
  });
});

describe("POST /api/logout", () => {
  it("returns 401 without a token", async () => {
    const res = await request(app).post("/api/logout");

    expect(res.status).toBe(401);
  });

  it("returns 401 for an invalid token", async () => {
    const res = await request(app).post("/api/logout").set("Authorization", "Bearer invalid-token");

    expect(res.status).toBe(401);
  });

  it("returns 204 for a valid token", async () => {
    await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, $2)", [
      "logout@example.com",
      await bcrypt.hash("password", 10),
    ]);
    const login = await request(app)
      .post("/api/login")
      .send({ email: "logout@example.com", password: "password" });

    const res = await request(app)
      .post("/api/logout")
      .set("Authorization", `Bearer ${login.body.token}`);

    expect(res.status).toBe(204);
  });
});

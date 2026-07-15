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
  await pool.query("DELETE FROM books");
});

describe("GET /api/books", () => {
  it("requires authentication", async () => {
    const res = await request(app).get("/api/books");

    expect(res.status).toBe(401);
  });

  it("returns an empty list initially", async () => {
    const res = await request(app).get("/api/books").set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns created books", async () => {
    await request(app).post("/api/books").set(authHeader()).send({ title: "Book A" });
    await request(app).post("/api/books").set(authHeader()).send({ title: "Book B" });

    const res = await request(app).get("/api/books").set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body.map((book: { title: string }) => book.title)).toEqual(["Book A", "Book B"]);
  });
});

describe("GET /api/books/:id", () => {
  it("returns 404 for an unknown id", async () => {
    const res = await request(app).get("/api/books/999").set(authHeader());

    expect(res.status).toBe(404);
  });

  it("returns the requested book", async () => {
    const created = await request(app)
      .post("/api/books")
      .set(authHeader())
      .send({ title: "Book C", author: "Author C" });

    const res = await request(app).get(`/api/books/${created.body.id}`).set(authHeader());

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Book C", author: "Author C" });
  });
});

describe("POST /api/books", () => {
  it("returns 400 when title is missing", async () => {
    const res = await request(app).post("/api/books").set(authHeader()).send({ author: "Author" });

    expect(res.status).toBe(400);
  });

  it("creates a book with only the required title", async () => {
    const res = await request(app).post("/api/books").set(authHeader()).send({ title: "Book D" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Book D",
      author: null,
      publisher: null,
      isbn13: null,
    });
  });

  it("creates a book with all fields", async () => {
    const res = await request(app).post("/api/books").set(authHeader()).send({
      title: "Book E",
      author: "Author E",
      publisher: "Publisher E",
      publishedDate: "2024-01-01",
      isbn13: "9781234567890",
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Book E",
      author: "Author E",
      publisher: "Publisher E",
      isbn13: "9781234567890",
    });
  });
});

describe("PUT /api/books/:id", () => {
  it("returns 400 when title is missing", async () => {
    const created = await request(app).post("/api/books").set(authHeader()).send({ title: "Book F" });

    const res = await request(app)
      .put(`/api/books/${created.body.id}`)
      .set(authHeader())
      .send({ author: "New Author" });

    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app)
      .put("/api/books/999")
      .set(authHeader())
      .send({ title: "New title" });

    expect(res.status).toBe(404);
  });

  it("updates a book", async () => {
    const created = await request(app).post("/api/books").set(authHeader()).send({ title: "Book G" });

    const res = await request(app)
      .put(`/api/books/${created.body.id}`)
      .set(authHeader())
      .send({ title: "Book G updated", author: "Author G" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Book G updated", author: "Author G" });
  });
});

describe("DELETE /api/books/:id", () => {
  it("returns 404 for an unknown id", async () => {
    const res = await request(app).delete("/api/books/999").set(authHeader());

    expect(res.status).toBe(404);
  });

  it("deletes a book", async () => {
    const created = await request(app).post("/api/books").set(authHeader()).send({ title: "Book H" });

    const res = await request(app).delete(`/api/books/${created.body.id}`).set(authHeader());

    expect(res.status).toBe(204);

    const getRes = await request(app).get(`/api/books/${created.body.id}`).set(authHeader());
    expect(getRes.status).toBe(404);
  });
});

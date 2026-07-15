import type { Book } from "./types";

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `リクエストに失敗しました (${res.status})`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export function login(email: string, password: string): Promise<{ token: string }> {
  return request("/api/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export function logout(token: string): Promise<void> {
  return request("/api/logout", { method: "POST" }, token);
}

export function fetchBooks(token: string): Promise<Book[]> {
  return request("/api/books", {}, token);
}

export function fetchBook(id: string, token: string): Promise<Book> {
  return request(`/api/books/${id}`, {}, token);
}

export interface BookInput {
  title: string;
  author?: string;
  publisher?: string;
  publishedDate?: string;
  isbn13?: string;
}

export function createBook(input: BookInput, token: string): Promise<Book> {
  return request("/api/books", { method: "POST", body: JSON.stringify(input) }, token);
}

export function deleteBook(id: string, token: string): Promise<void> {
  return request(`/api/books/${id}`, { method: "DELETE" }, token);
}

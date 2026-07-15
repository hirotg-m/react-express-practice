import { useState } from "react";
import { createBook, deleteBook, fetchBook, fetchBooks, logout } from "../api";
import type { Book } from "../types";

interface Props {
  token: string;
  onLogout: () => void;
}

export function Dashboard({ token, onLogout }: Props) {
  async function handleLogout() {
    try {
      await logout(token);
    } finally {
      onLogout();
    }
  }

  return (
    <div>
      <h1>ダッシュボード</h1>
      <button type="button" onClick={handleLogout}>
        ログアウト
      </button>

      <BookListSection token={token} />
      <BookRegisterSection token={token} />
      <BookLookupSection token={token} />
      <BookDeleteSection token={token} />
    </div>
  );
}

function BookListSection({ token }: { token: string }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleFetch() {
    setError(null);
    try {
      setBooks(await fetchBooks(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "取得に失敗しました");
    }
  }

  return (
    <section>
      <h2>書籍一覧の表示</h2>
      <button type="button" onClick={handleFetch}>
        取得
      </button>
      {error && <p role="alert">{error}</p>}
      <ul>
        {books.map((book) => (
          <li key={book.id}>
            #{book.id} {book.title} {book.author ? `/ ${book.author}` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BookRegisterSection({ token }: { token: string }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [publishedDate, setPublishedDate] = useState("");
  const [isbn13, setIsbn13] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const book = await createBook(
        {
          title,
          author: author || undefined,
          publisher: publisher || undefined,
          publishedDate: publishedDate || undefined,
          isbn13: isbn13 || undefined,
        },
        token,
      );
      setMessage(`書籍を登録しました (id: ${book.id})`);
      setTitle("");
      setAuthor("");
      setPublisher("");
      setPublishedDate("");
      setIsbn13("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "登録に失敗しました");
    }
  }

  return (
    <section>
      <h2>書籍の登録</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>
            タイトル（必須）
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
        </div>
        <div>
          <label>
            著者名
            <input value={author} onChange={(e) => setAuthor(e.target.value)} />
          </label>
        </div>
        <div>
          <label>
            出版社
            <input value={publisher} onChange={(e) => setPublisher(e.target.value)} />
          </label>
        </div>
        <div>
          <label>
            発売日
            <input
              type="date"
              value={publishedDate}
              onChange={(e) => setPublishedDate(e.target.value)}
            />
          </label>
        </div>
        <div>
          <label>
            ISBN-13
            <input value={isbn13} onChange={(e) => setIsbn13(e.target.value)} />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        {message && <p>{message}</p>}
        <button type="submit">登録</button>
      </form>
    </section>
  );
}

function BookLookupSection({ token }: { token: string }) {
  const [id, setId] = useState("");
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFetch() {
    setError(null);
    setBook(null);
    try {
      setBook(await fetchBook(id, token));
    } catch (err) {
      setError(err instanceof Error ? err.message : "取得に失敗しました");
    }
  }

  return (
    <section>
      <h2>書籍を指定して表示</h2>
      <label>
        id
        <input value={id} onChange={(e) => setId(e.target.value)} />
      </label>
      <button type="button" onClick={handleFetch}>
        取得
      </button>
      {error && <p role="alert">{error}</p>}
      {book && (
        <dl>
          <dt>id</dt>
          <dd>{book.id}</dd>
          <dt>タイトル</dt>
          <dd>{book.title}</dd>
          <dt>著者名</dt>
          <dd>{book.author}</dd>
          <dt>出版社</dt>
          <dd>{book.publisher}</dd>
          <dt>発売日</dt>
          <dd>{book.published_date}</dd>
          <dt>ISBN-13</dt>
          <dd>{book.isbn13}</dd>
        </dl>
      )}
    </section>
  );
}

function BookDeleteSection({ token }: { token: string }) {
  const [id, setId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setError(null);
    setMessage(null);
    try {
      await deleteBook(id, token);
      setMessage(`id: ${id} を削除しました`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  return (
    <section>
      <h2>書籍を指定して削除</h2>
      <label>
        id
        <input value={id} onChange={(e) => setId(e.target.value)} />
      </label>
      <button type="button" onClick={handleDelete}>
        削除
      </button>
      {error && <p role="alert">{error}</p>}
      {message && <p>{message}</p>}
    </section>
  );
}

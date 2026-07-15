export interface Book {
  id: number;
  title: string;
  author: string | null;
  publisher: string | null;
  published_date: string | null;
  isbn13: string | null;
}

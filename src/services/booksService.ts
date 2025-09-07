import type { NeonQueryFunction } from '@neondatabase/serverless';
import type { BookCreateInput, BookUpdateInput } from '../schemas/book';

export interface Book {
  id: number;
  title: string;
  author: string;
  year: number | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export function createBooksService(sql: NeonQueryFunction<false, false>) {
  return {
    async list({ limit, offset }: { limit: number; offset: number; }): Promise<Book[]> {
      const rows = await sql<Book[]>`select id, title, author, year, description, created_at, updated_at from books order by id desc limit ${limit} offset ${offset}`;
      return rows;
    },
    async getById(id: number): Promise<Book | null> {
      const rows = await sql<Book[]>`select id, title, author, year, description, created_at, updated_at from books where id = ${id}`;
      return rows[0] || null;
    },
    async create(input: BookCreateInput): Promise<Book> {
      const rows = await sql<Book[]>`insert into books (title, author, year, description) values (${input.title}, ${input.author}, ${input.year ?? null}, ${input.description ?? null}) returning id, title, author, year, description, created_at, updated_at`;
      return rows[0];
    },
    async update(id: number, fields: BookUpdateInput): Promise<Book | null> {
      const v = {
        title: Object.prototype.hasOwnProperty.call(fields, 'title') ? fields.title! : null,
        author: Object.prototype.hasOwnProperty.call(fields, 'author') ? fields.author! : null,
        year: Object.prototype.hasOwnProperty.call(fields, 'year') ? fields.year! : null,
        description: Object.prototype.hasOwnProperty.call(fields, 'description') ? fields.description! : null
      };
      const rows = await sql<Book[]>`update books set
        title = coalesce(${v.title}, title),
        author = coalesce(${v.author}, author),
        year = coalesce(${v.year}, year),
        description = coalesce(${v.description}, description),
        updated_at = now()
        where id = ${id}
        returning id, title, author, year, description, created_at, updated_at`;
      return rows[0] || null;
    },
    async remove(id: number): Promise<number | null> {
      const rows = await sql<{ id: number }[]>`delete from books where id = ${id} returning id`;
      return rows[0]?.id ?? null;
    }
  };
}



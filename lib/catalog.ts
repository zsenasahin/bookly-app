import { Platform } from 'react-native';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Book } from '@/types';

const OL_SEARCH = 'https://openlibrary.org/search.json';
const MIN_CATALOG_SIZE = 40;

const SEED_QUERIES: { q: string; shelves: string[] }[] = [
  { q: 'subject:fiction', shelves: ['Kurgu', 'Trend'] },
  { q: 'subject:classics', shelves: ['Klasikler'] },
  { q: 'subject:romance', shelves: ['Romantik', 'Kurgu'] },
  { q: 'subject:mystery', shelves: ['Gizem', 'Kurgu'] },
  { q: 'subject:science_fiction', shelves: ['Bilim Kurgu', 'Kurgu'] },
  { q: 'subject:history', shelves: ['Kurgu Dışı'] },
];

type OLDoc = {
  key?: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  isbn?: string[];
  publisher?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  subject?: string[];
  language?: string[];
  first_sentence?: string | string[];
};

function olHeaders(): HeadersInit {
  if (Platform.OS === 'web') return { Accept: 'application/json' };
  return {
    Accept: 'application/json',
    'User-Agent': 'DijitalKutuphane/1.0 (catalog-sync)',
  };
}

function workIdFromKey(key?: string): string | null {
  if (!key) return null;
  const work = key.match(/OL\d+W/i);
  if (work) return work[0].toUpperCase();
  const edition = key.match(/OL\d+M/i);
  if (edition) return edition[0].toUpperCase();
  return key.replace(/\//g, '_');
}

function mapDocToBook(doc: OLDoc, extraShelves: string[] = []): Book | null {
  const id = workIdFromKey(doc.key);
  if (!id || !doc.title) return null;

  const isbn = doc.isbn?.[0] ?? null;
  const coverUrl = doc.cover_i
    ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
    : isbn
      ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
      : null;

  const sentence = Array.isArray(doc.first_sentence)
    ? doc.first_sentence[0]
    : doc.first_sentence;

  const categories = Array.from(
    new Set([...(extraShelves ?? []), ...(doc.subject ?? []).slice(0, 6)])
  );

  return {
    id,
    google_books_id: id,
    title: doc.title,
    authors: doc.author_name ?? [],
    description: sentence ?? null,
    cover_url: coverUrl,
    publisher: doc.publisher?.[0] ?? null,
    published_date: doc.first_publish_year?.toString() ?? null,
    page_count: doc.number_of_pages_median ?? null,
    categories,
    language: doc.language?.[0] ?? null,
    isbn,
    created_at: new Date().toISOString(),
  };
}

export function toBookRow(book: Book) {
  const id = book.google_books_id || book.id;
  return {
    id,
    google_books_id: id,
    title: book.title,
    authors: book.authors ?? [],
    description: book.description,
    cover_url: book.cover_url,
    publisher: book.publisher,
    published_date: book.published_date,
    page_count: book.page_count,
    categories: book.categories ?? [],
    language: book.language,
    isbn: book.isbn,
  };
}

export async function saveBooksToDb(books: Book[]): Promise<void> {
  if (!books.length) return;
  const rows = books.map(toBookRow);
  const { error: rpcError } = await supabase.rpc('upsert_catalog_books', { p_books: rows });
  if (!rpcError) return;

  const { error } = await supabase.from('books').upsert(rows, { onConflict: 'id' });
  if (error) {
    console.warn('Kitap kataloğu kaydedilemedi:', rpcError.message, error.message);
    throw error;
  }
}

async function fetchFromOpenLibrary(
  query: string,
  limit = 20,
  offset = 0,
  extraShelves: string[] = []
): Promise<{ books: Book[]; totalItems: number }> {
  const params = new URLSearchParams({
    q: query,
    limit: String(Math.min(limit, 40)),
    offset: String(offset),
    fields:
      'key,title,author_name,cover_i,isbn,publisher,first_publish_year,number_of_pages_median,subject,language,first_sentence',
  });

  const response = await fetch(`${OL_SEARCH}?${params.toString()}`, { headers: olHeaders() });
  if (!response.ok) {
    throw new Error(`Katalog API hatası: ${response.status}`);
  }

  const data = await response.json();
  const books = ((data.docs ?? []) as OLDoc[])
    .map((doc) => mapDocToBook(doc, extraShelves))
    .filter((b): b is Book => b !== null);

  return { books, totalItems: data.numFound ?? books.length };
}

async function ingestQuery(query: string, extraShelves: string[] = [], limit = 20): Promise<Book[]> {
  const { books } = await fetchFromOpenLibrary(query, limit, 0, extraShelves);
  await saveBooksToDb(books);
  return books;
}

let seedPromise: Promise<void> | null = null;

async function catalogCount(): Promise<number> {
  const { count } = await supabase.from('books').select('*', { count: 'exact', head: true });
  return count ?? 0;
}

async function seedCatalog(): Promise<void> {
  const count = await catalogCount();
  if (count >= MIN_CATALOG_SIZE) return;

  for (const item of SEED_QUERIES) {
    try {
      await ingestQuery(item.q, item.shelves, 20);
    } catch (e) {
      console.warn('Katalog senkron hatası:', item.q, e);
    }
  }
}

export async function ensureCatalogSeeded(): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase ayarları eksik. .env dosyasına EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY ekleyin.');
  }
  if (!seedPromise) {
    seedPromise = seedCatalog().catch((e) => {
      seedPromise = null;
      throw e;
    });
  }
  return seedPromise;
}

function sanitizeQuery(query: string): string {
  return query.replace(/[%_(),]/g, ' ').trim().slice(0, 80);
}

export async function searchBooksInDb(
  query: string,
  maxResults = 20
): Promise<{ books: Book[]; totalItems: number }> {
  const q = sanitizeQuery(query);
  if (!q) return { books: [], totalItems: 0 };

  const { data, error } = await supabase.rpc('search_catalog', { q, max_rows: maxResults });
  if (!error && data) {
    return { books: data as Book[], totalItems: data.length };
  }

  const like = `%${q}%`;
  const { data: fallback, error: fbError } = await supabase
    .from('books')
    .select('*')
    .or(`title.ilike.${like},isbn.ilike.${like},publisher.ilike.${like}`)
    .limit(maxResults);

  if (fbError) throw fbError;
  return { books: (fallback ?? []) as Book[], totalItems: fallback?.length ?? 0 };
}

export async function getBooksByShelf(shelf: string, maxResults = 20): Promise<Book[]> {
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .contains('categories', [shelf])
    .limit(maxResults);

  if (!error && data && data.length > 0) return data as Book[];

  const { data: recent } = await supabase
    .from('books')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(maxResults);

  return (recent ?? []) as Book[];
}

export async function searchBooksAll(
  query: string,
  startIndex = 0,
  maxResults = 20
): Promise<{ books: Book[]; totalItems: number }> {
  if (!query.trim()) return { books: [], totalItems: 0 };

  await ensureCatalogSeeded();

  const fromDb = await searchBooksInDb(query, maxResults);
  if (fromDb.books.length > 0 || startIndex > 0) return fromDb;

  // Katalogda yoksa API'den bir kez çek, DB'ye yaz, sonra DB'den dön
  try {
    await ingestQuery(query, [], maxResults);
  } catch (e) {
    console.warn('Eksik kitaplar API ile doldurulamadı:', e);
    return fromDb;
  }

  return searchBooksInDb(query, maxResults);
}

export async function searchBooks(
  query: string,
  startIndex = 0,
  maxResults = 20
): Promise<{ books: Book[]; totalItems: number }> {
  return searchBooksAll(query, startIndex, maxResults);
}

async function fetchWorkById(id: string): Promise<Book | null> {
  const workId = workIdFromKey(id) ?? id;
  const { books } = await fetchFromOpenLibrary(`key:/works/${workId}`, 1);
  if (books[0]) return books[0];

  const response = await fetch(`https://openlibrary.org/works/${encodeURIComponent(workId)}.json`, {
    headers: olHeaders(),
  });
  if (!response.ok) return null;
  const work = await response.json();
  const description =
    typeof work.description === 'string'
      ? work.description
      : work.description?.value ?? null;
  const coverId = work.covers?.[0];

  return {
    id: workId,
    google_books_id: workId,
    title: work.title ?? 'Başlıksız',
    authors: [],
    description,
    cover_url: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null,
    publisher: null,
    published_date: work.first_publish_date ?? null,
    page_count: null,
    categories: (work.subjects ?? []).slice(0, 8),
    language: null,
    isbn: null,
    created_at: new Date().toISOString(),
  };
}

export async function getBookById(bookId: string): Promise<Book | null> {
  if (!bookId) return null;
  const id = decodeURIComponent(bookId);

  const { data } = await supabase.from('books').select('*').eq('id', id).maybeSingle();
  if (data) return data as Book;

  const { data: byExternal } = await supabase
    .from('books')
    .select('*')
    .eq('google_books_id', id)
    .maybeSingle();
  if (byExternal) return byExternal as Book;

  const fetched = await fetchWorkById(id);
  if (fetched) {
    try {
      await saveBooksToDb([fetched]);
    } catch {
      // Detay yine de gösterilsin
    }
  }
  return fetched;
}

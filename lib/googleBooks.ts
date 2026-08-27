import { GoogleBooksVolume, GoogleBooksResponse, Book } from '@/types';

const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;
const BASE_URL = 'https://www.googleapis.com/books/v1';

// Google Books Volume'u kendi Book tipimize dönüştür
export function mapVolumeToBook(volume: GoogleBooksVolume): Book {
  const info = volume.volumeInfo;
  const isbn =
    info.industryIdentifiers?.find(
      (id) => id.type === 'ISBN_13' || id.type === 'ISBN_10'
    )?.identifier ?? null;

  // Kapak resmi URL'sini HTTPS'e çevir ve büyük boyutu al
  const coverUrl =
    info.imageLinks?.thumbnail?.replace('http://', 'https://').replace('zoom=1', 'zoom=3') ??
    info.imageLinks?.smallThumbnail?.replace('http://', 'https://') ??
    null;

  return {
    id: volume.id,
    google_books_id: volume.id,
    title: info.title ?? 'Başlıksız',
    authors: info.authors ?? [],
    description: info.description ?? null,
    cover_url: coverUrl,
    publisher: info.publisher ?? null,
    published_date: info.publishedDate ?? null,
    page_count: info.pageCount ?? null,
    categories: info.categories ?? [],
    language: info.language ?? null,
    isbn,
    created_at: new Date().toISOString(),
  };
}

// Kitap arama
export async function searchBooks(
  query: string,
  startIndex = 0,
  maxResults = 20
): Promise<{ books: Book[]; totalItems: number }> {
  if (!query.trim()) return { books: [], totalItems: 0 };

  const params = new URLSearchParams({
    q: query,
    startIndex: startIndex.toString(),
    maxResults: maxResults.toString(),
    langRestrict: 'tr',
    ...(API_KEY ? { key: API_KEY } : {}),
  });

  const url = `${BASE_URL}/volumes?${params.toString()}`;
  console.log('Fetching Google Books API:', url);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Google Books API hatası: ${response.status}`);
  }

  const data: GoogleBooksResponse = await response.json();
  const books = (data.items ?? []).map(mapVolumeToBook);

  return { books, totalItems: data.totalItems };
}

// Dil kısıtlaması olmadan arama (geniş arama)
export async function searchBooksAll(
  query: string,
  startIndex = 0,
  maxResults = 20
): Promise<{ books: Book[]; totalItems: number }> {
  if (!query.trim()) return { books: [], totalItems: 0 };

  const params = new URLSearchParams({
    q: query,
    startIndex: startIndex.toString(),
    maxResults: maxResults.toString(),
    ...(API_KEY ? { key: API_KEY } : {}),
  });

  const url = `${BASE_URL}/volumes?${params.toString()}`;
  console.log('Fetching Google Books API (All):', url);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Google Books API hatası: ${response.status}`);
  }

  const data: GoogleBooksResponse = await response.json();
  const books = (data.items ?? []).map(mapVolumeToBook);

  return { books, totalItems: data.totalItems };
}

// Kitap ID'si ile detay getir
export async function getBookById(googleBooksId: string): Promise<Book | null> {
  const params = API_KEY ? `?key=${API_KEY}` : '';
  const response = await fetch(`${BASE_URL}/volumes/${googleBooksId}${params}`);

  if (!response.ok) {
    if (response.status === 404) return null;
    throw new Error(`Google Books API hatası: ${response.status}`);
  }

  const volume: GoogleBooksVolume = await response.json();
  return mapVolumeToBook(volume);
}

// Kullanıcı profili
export interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio?: string;
  reading_goal?: number;
  created_at: string;
}

// Kitap (Google Books API / Supabase)
export interface Book {
  id: string;
  google_books_id: string;
  title: string;
  authors: string[];
  description: string | null;
  cover_url: string | null;
  publisher: string | null;
  published_date: string | null;
  page_count: number | null;
  categories: string[];
  language: string | null;
  isbn: string | null;
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  book_id?: string;
  book_title?: string;
  type: 'quote' | 'text';
  content: string;
  created_at: string;
  user?: Profile;
}

// Kullanıcı kitap durumu
export type ReadingStatus = 'want_to_read' | 'reading' | 'completed' | 'abandoned';

export interface UserBook {
  id: string;
  user_id: string;
  book_id: string;
  status: ReadingStatus;
  started_at: string | null;
  finished_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  book?: Book;
}

// Google Books API yanıtı
export interface GoogleBooksVolume {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    description?: string;
    imageLinks?: {
      thumbnail?: string;
      smallThumbnail?: string;
    };
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    language?: string;
    industryIdentifiers?: Array<{
      type: string;
      identifier: string;
    }>;
  };
}

export interface GoogleBooksResponse {
  totalItems: number;
  items?: GoogleBooksVolume[];
}

// Okuma durumu etiketleri (Türkçe)
export const STATUS_LABELS: Record<ReadingStatus, string> = {
  want_to_read: 'Okunacak',
  reading: 'Okunuyor',
  completed: 'Tamamlandı',
  abandoned: 'Yarım Bıraktım',
};

// Bookly warm literary palette — forest green, gold, burgundy, brown
export const STATUS_COLORS: Record<ReadingStatus, string> = {
  want_to_read: '#2D5A3D',
  reading: '#B8792A',
  completed: '#7A2535',
  abandoned: '#6B4F3A',
};

export const STATUS_EMOJI: Record<ReadingStatus, string> = {
  want_to_read: '📌',
  reading: '📖',
  completed: '✅',
  abandoned: '⏸️',
};

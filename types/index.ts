// Kullanıcı profili
export interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio?: string;
  reading_goal?: number;
  coins?: number;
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
  type: 'quote' | 'text' | 'review' | 'book_log';
  content: string;
  created_at: string;
  user?: Profile;
  // Etkileşim sayıları (sorgu ile doldurulur)
  likes_count?: number;
  comments_count?: number;
  reposts_count?: number;
  is_liked?: boolean;
  is_saved?: boolean;
  is_reposted?: boolean;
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
  rating?: number;
  current_page?: number;
  created_at: string;
  updated_at: string;
  book?: Book;
}

// Sosyal etkileşim tipleri
export interface PostLike {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
}

export interface PostComment {
  id: string;
  user_id: string;
  post_id: string;
  content: string;
  created_at: string;
  user?: Profile;
}

export interface PostRepost {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
}

export interface PostSave {
  id: string;
  user_id: string;
  post_id: string;
  created_at: string;
}

export interface Follow {
  id: string;
  follower_id: string;
  following_id: string;
  created_at: string;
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

// Çevrimiçi Kütüphane Theme - Brown, Beige, Yellow, Khaki
export const STATUS_COLORS: Record<ReadingStatus, string> = {
  want_to_read: '#8B7355',   // Kahverengi (Brown)
  reading: '#D4AF37',        // Sarı / Altın (Yellow/Gold)
  completed: '#556B2F',      // Haki Yeşili (Khaki)
  abandoned: '#8C7A6B',      // Soluk Kahverengi/Bej (Muted Brown)
};

export const STATUS_EMOJI: Record<ReadingStatus, string> = {
  want_to_read: '📌',
  reading: '📖',
  completed: '✅',
  abandoned: '⏸️',
};

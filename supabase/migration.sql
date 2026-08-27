-- =============================================
-- Dijital Kütüphane — Supabase Veritabanı Şeması
-- Bu SQL'i Supabase Dashboard > SQL Editor'da çalıştırın
-- Bu dosya artık tekrar tekrar çalıştırılabilir (Idempotent)
-- =============================================

-- Kullanıcı profilleri tablosu
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  reading_goal INTEGER DEFAULT 20,
  coins INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Kitaplar tablosu (Google Books'tan gelen veriler)
CREATE TABLE IF NOT EXISTS public.books (
  id TEXT PRIMARY KEY,  -- Google Books ID
  google_books_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  authors TEXT[] DEFAULT '{}',
  description TEXT,
  cover_url TEXT,
  publisher TEXT,
  published_date TEXT,
  page_count INTEGER,
  categories TEXT[] DEFAULT '{}',
  language TEXT,
  isbn TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Okuma durumu enum (IF NOT EXISTS DO bloğu ile)
DO $$ BEGIN
  CREATE TYPE reading_status AS ENUM (
    'want_to_read',
    'reading',
    'completed',
    'abandoned'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Kullanıcı kitap ilişkileri tablosu
CREATE TABLE IF NOT EXISTS public.user_books (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  book_id TEXT REFERENCES public.books(id) ON DELETE CASCADE NOT NULL,
  status reading_status NOT NULL DEFAULT 'want_to_read',
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  notes TEXT,
  rating INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, book_id)
);

-- Eğer tablo zaten varsa rating sütununu güvenli bir şekilde ekle
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_books' AND column_name='rating') THEN
        ALTER TABLE public.user_books ADD COLUMN rating INTEGER;
    END IF;
END $$;

-- Paylaşımlar (Alıntılar) Tablosu
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  book_id TEXT REFERENCES public.books(id) ON DELETE SET NULL,
  book_title TEXT,
  type TEXT DEFAULT 'quote',
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- =============================================
-- Row Level Security (RLS) Politikaları
-- =============================================

-- Profiles RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcılar kendi profilini görebilir" ON public.profiles;
CREATE POLICY "Kullanıcılar kendi profilini görebilir"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Kullanıcılar kendi profilini güncelleyebilir" ON public.profiles;
CREATE POLICY "Kullanıcılar kendi profilini güncelleyebilir"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Kullanıcılar profil oluşturabilir" ON public.profiles;
CREATE POLICY "Kullanıcılar profil oluşturabilir"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Books RLS
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes kitapları görebilir" ON public.books;
CREATE POLICY "Herkes kitapları görebilir"
  ON public.books FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated kullanıcılar kitap ekleyebilir" ON public.books;
CREATE POLICY "Authenticated kullanıcılar kitap ekleyebilir"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated kullanıcılar kitap güncelleyebilir" ON public.books;
CREATE POLICY "Authenticated kullanıcılar kitap güncelleyebilir"
  ON public.books FOR UPDATE
  TO authenticated
  USING (true);

-- User Books RLS
ALTER TABLE public.user_books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcılar kendi kitaplarını görebilir" ON public.user_books;
CREATE POLICY "Kullanıcılar kendi kitaplarını görebilir"
  ON public.user_books FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi kitaplarını ekleyebilir" ON public.user_books;
CREATE POLICY "Kullanıcılar kendi kitaplarını ekleyebilir"
  ON public.user_books FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi kitaplarını güncelleyebilir" ON public.user_books;
CREATE POLICY "Kullanıcılar kendi kitaplarını güncelleyebilir"
  ON public.user_books FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi kitaplarını silebilir" ON public.user_books;
CREATE POLICY "Kullanıcılar kendi kitaplarını silebilir"
  ON public.user_books FOR DELETE
  USING (auth.uid() = user_id);

-- Posts RLS
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes gönderileri görebilir" ON public.posts;
CREATE POLICY "Herkes gönderileri görebilir"
  ON public.posts FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Kullanıcılar kendi gönderilerini silebilir" ON public.posts;
CREATE POLICY "Kullanıcılar kendi gönderilerini silebilir"
  ON public.posts FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar gönderi oluşturabilir" ON public.posts;
CREATE POLICY "Kullanıcılar gönderi oluşturabilir"
  ON public.posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- =============================================
-- Trigger: Yeni kullanıcı kaydolduğunda profil oluştur
-- =============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, username)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    split_part(new.email, '@', 1)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- =============================================
-- Trigger: user_books updated_at otomatik güncelle
-- =============================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_books_updated_at ON public.user_books;
CREATE TRIGGER update_user_books_updated_at
  BEFORE UPDATE ON public.user_books
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at();

-- =============================================
-- İndeksler (performans için)
-- =============================================

CREATE INDEX IF NOT EXISTS idx_user_books_user_id ON public.user_books(user_id);
CREATE INDEX IF NOT EXISTS idx_user_books_status ON public.user_books(status);
CREATE INDEX IF NOT EXISTS idx_user_books_updated ON public.user_books(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON public.posts(user_id);

-- =============================================
-- user_books: current_page sütunu (yüzdelik ilerleme için)
-- =============================================
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='user_books' AND column_name='current_page') THEN
        ALTER TABLE public.user_books ADD COLUMN current_page INTEGER DEFAULT 0;
    END IF;
END $$;

-- =============================================
-- Beğeni Tablosu
-- =============================================
CREATE TABLE IF NOT EXISTS public.post_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes beğenileri görebilir" ON public.post_likes;
CREATE POLICY "Herkes beğenileri görebilir"
  ON public.post_likes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Kullanıcılar beğeni ekleyebilir" ON public.post_likes;
CREATE POLICY "Kullanıcılar beğeni ekleyebilir"
  ON public.post_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi beğenilerini silebilir" ON public.post_likes;
CREATE POLICY "Kullanıcılar kendi beğenilerini silebilir"
  ON public.post_likes FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON public.post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON public.post_likes(user_id);

-- =============================================
-- Yorum Tablosu
-- =============================================
CREATE TABLE IF NOT EXISTS public.post_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes yorumları görebilir" ON public.post_comments;
CREATE POLICY "Herkes yorumları görebilir"
  ON public.post_comments FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Kullanıcılar yorum ekleyebilir" ON public.post_comments;
CREATE POLICY "Kullanıcılar yorum ekleyebilir"
  ON public.post_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi yorumlarını silebilir" ON public.post_comments;
CREATE POLICY "Kullanıcılar kendi yorumlarını silebilir"
  ON public.post_comments FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON public.post_comments(post_id);

-- =============================================
-- Tekrar Paylaşma Tablosu
-- =============================================
CREATE TABLE IF NOT EXISTS public.post_reposts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.post_reposts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes tekrar paylaşımları görebilir" ON public.post_reposts;
CREATE POLICY "Herkes tekrar paylaşımları görebilir"
  ON public.post_reposts FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Kullanıcılar tekrar paylaşım ekleyebilir" ON public.post_reposts;
CREATE POLICY "Kullanıcılar tekrar paylaşım ekleyebilir"
  ON public.post_reposts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi tekrar paylaşımlarını silebilir" ON public.post_reposts;
CREATE POLICY "Kullanıcılar kendi tekrar paylaşımlarını silebilir"
  ON public.post_reposts FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_post_reposts_post_id ON public.post_reposts(post_id);

-- =============================================
-- Kaydetme Tablosu
-- =============================================
CREATE TABLE IF NOT EXISTS public.post_saves (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, post_id)
);

ALTER TABLE public.post_saves ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanıcılar kendi kaydettiklerini görebilir" ON public.post_saves;
CREATE POLICY "Kullanıcılar kendi kaydettiklerini görebilir"
  ON public.post_saves FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kayıt ekleyebilir" ON public.post_saves;
CREATE POLICY "Kullanıcılar kayıt ekleyebilir"
  ON public.post_saves FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanıcılar kendi kayıtlarını silebilir" ON public.post_saves;
CREATE POLICY "Kullanıcılar kendi kayıtlarını silebilir"
  ON public.post_saves FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_post_saves_user_id ON public.post_saves(user_id);
CREATE INDEX IF NOT EXISTS idx_post_saves_post_id ON public.post_saves(post_id);

-- =============================================
-- Takip Tablosu
-- =============================================
CREATE TABLE IF NOT EXISTS public.follows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(follower_id, following_id)
);

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes takip ilişkilerini görebilir" ON public.follows;
CREATE POLICY "Herkes takip ilişkilerini görebilir"
  ON public.follows FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Kullanıcılar takip edebilir" ON public.follows;
CREATE POLICY "Kullanıcılar takip edebilir"
  ON public.follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "Kullanıcılar takibi bırakabilir" ON public.follows;
CREATE POLICY "Kullanıcılar takibi bırakabilir"
  ON public.follows FOR DELETE
  USING (auth.uid() = follower_id);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON public.follows(following_id);

-- Profiles tablosunu herkesin görebilmesi için (takip sistemi için gerekli)
DROP POLICY IF EXISTS "Herkes profilleri görebilir" ON public.profiles;
CREATE POLICY "Herkes profilleri görebilir"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

-- =============================================
-- Gamification (Oyunlaştırma) Trigger'ları
-- =============================================

-- 1. Kitap eklendiğinde (-2) / Güncellendiğinde durumuna göre Altın
CREATE OR REPLACE FUNCTION public.handle_book_gamification()
RETURNS TRIGGER AS $$
BEGIN
  -- Yeni ekleme (-2 Altın)
  IF (TG_OP = 'INSERT') THEN
    UPDATE public.profiles SET coins = coins - 2 WHERE id = NEW.user_id;
  -- Güncelleme
  ELSIF (TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status) THEN
    IF (NEW.status = 'completed') THEN
      UPDATE public.profiles SET coins = coins + 3 WHERE id = NEW.user_id;
    ELSIF (NEW.status = 'abandoned') THEN
      UPDATE public.profiles SET coins = coins + 1 WHERE id = NEW.user_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS book_gamification_trigger ON public.user_books;
CREATE TRIGGER book_gamification_trigger
  AFTER INSERT OR UPDATE ON public.user_books
  FOR EACH ROW EXECUTE PROCEDURE public.handle_book_gamification();

-- 2. Post (Alıntı/İnceleme) paylaşıldığında Altın
CREATE OR REPLACE FUNCTION public.handle_post_gamification()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.type = 'quote') THEN
    UPDATE public.profiles SET coins = coins + 1 WHERE id = NEW.user_id;
  ELSE
    UPDATE public.profiles SET coins = coins + 5 WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS post_gamification_trigger ON public.posts;
CREATE TRIGGER post_gamification_trigger
  AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE PROCEDURE public.handle_post_gamification();


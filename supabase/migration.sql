-- =============================================
-- Dijital Kütüphane — Supabase Veritabanı Şeması
-- Bu SQL'i Supabase Dashboard > SQL Editor'da çalıştırın
-- =============================================

-- Kullanıcı profilleri tablosu
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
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
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, book_id)
);

-- =============================================
-- Row Level Security (RLS) Politikaları
-- =============================================

-- Profiles RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Kullanıcılar kendi profilini görebilir"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Kullanıcılar kendi profilini güncelleyebilir"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Kullanıcılar profil oluşturabilir"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Books RLS (herkes okuyabilir, authenticated kullanıcılar ekleyebilir)
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Herkes kitapları görebilir"
  ON public.books FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated kullanıcılar kitap ekleyebilir"
  ON public.books FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated kullanıcılar kitap güncelleyebilir"
  ON public.books FOR UPDATE
  TO authenticated
  USING (true);

-- User Books RLS
ALTER TABLE public.user_books ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Kullanıcılar kendi kitaplarını görebilir"
  ON public.user_books FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Kullanıcılar kendi kitaplarını ekleyebilir"
  ON public.user_books FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Kullanıcılar kendi kitaplarını güncelleyebilir"
  ON public.user_books FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Kullanıcılar kendi kitaplarını silebilir"
  ON public.user_books FOR DELETE
  USING (auth.uid() = user_id);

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

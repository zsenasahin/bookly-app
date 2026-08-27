import { supabase } from '@/lib/supabase';
import { saveBooksToDb } from '@/lib/catalog';
import { ADD_BOOK_COST, InsufficientCoinsError } from '@/lib/coins';
import { Book, ReadingStatus, STATUS_LABELS, UserBook } from '@/types';

function throwIfCoinError(error: { code?: string; message?: string } | null) {
  if (!error) return;
  if (error.code === 'P0001' || (error.message || '').toLowerCase().includes('yetersiz coin')) {
    throw new InsufficientCoinsError();
  }
}

async function getCoins(userId: string): Promise<number> {
  const { data } = await supabase.from('profiles').select('coins').eq('id', userId).maybeSingle();
  return data?.coins ?? 0;
}

async function assertCanAddBook(userId: string) {
  const coins = await getCoins(userId);
  if (coins < ADD_BOOK_COST) throw new InsufficientCoinsError();
}

export async function fetchUserBooks(userId: string): Promise<UserBook[]> {
  const { data, error } = await supabase
    .from('user_books')
    .select('*, book:books(*)')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as UserBook[];
}

export async function fetchUserBook(userId: string, bookId: string): Promise<UserBook | null> {
  const { data, error } = await supabase
    .from('user_books')
    .select('*')
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .maybeSingle();

  if (error) throw error;
  return (data as UserBook) ?? null;
}

export async function setReadingStatus(params: {
  userId: string;
  book: Book;
  status: ReadingStatus;
  existing?: UserBook | null;
}): Promise<UserBook> {
  const { userId, book, status, existing } = params;
  await saveBooksToDb([book]);
  if (!existing) await assertCanAddBook(userId);
  const bookId = book.google_books_id || book.id;
  const now = new Date().toISOString();

  const patch: Record<string, unknown> = {
    user_id: userId,
    book_id: bookId,
    status,
    updated_at: now,
  };

  if (status === 'reading' && !existing?.started_at) patch.started_at = now;
  if (status === 'completed') patch.finished_at = now;

  if (existing) {
    const { data, error } = await supabase
      .from('user_books')
      .update(patch)
      .eq('id', existing.id)
      .select()
      .single();
    if (error) throw error;
    return data as UserBook;
  }

  const { data, error } = await supabase
    .from('user_books')
    .upsert(
      {
        ...patch,
        started_at: status === 'reading' ? now : null,
        finished_at: status === 'completed' ? now : null,
      },
      { onConflict: 'user_id,book_id' }
    )
    .select()
    .single();

  throwIfCoinError(error);
  if (error) throw error;

  await supabase.from('posts').insert({
    user_id: userId,
    book_id: bookId,
    book_title: book.title,
    type: 'book_log',
    content: STATUS_LABELS[status],
  });

  return data as UserBook;
}

export async function deleteUserBook(userBookId: string): Promise<void> {
  const { error } = await supabase.from('user_books').delete().eq('id', userBookId);
  if (error) throw error;
}

export async function updateUserBook(
  userBookId: string,
  values: Partial<Pick<UserBook, 'rating' | 'notes' | 'current_page' | 'status' | 'finished_at' | 'started_at'>>
): Promise<UserBook> {
  const { data, error } = await supabase
    .from('user_books')
    .update(values)
    .eq('id', userBookId)
    .select()
    .single();
  if (error) throw error;
  return data as UserBook;
}

export async function upsertRating(params: {
  userId: string;
  book: Book;
  rating: number;
  existing?: UserBook | null;
}): Promise<UserBook> {
  const { userId, book, rating, existing } = params;
  await saveBooksToDb([book]);

  if (existing) {
    return updateUserBook(existing.id, { rating });
  }

  await assertCanAddBook(userId);

  const { data, error } = await supabase
    .from('user_books')
    .upsert(
      {
        user_id: userId,
        book_id: book.google_books_id || book.id,
        status: 'want_to_read',
        rating,
      },
      { onConflict: 'user_id,book_id' }
    )
    .select()
    .single();
  throwIfCoinError(error);
  if (error) throw error;
  return data as UserBook;
}

export async function saveNotes(params: {
  userId: string;
  book: Book;
  notes: string | null;
  existing?: UserBook | null;
}): Promise<UserBook> {
  const { userId, book, notes, existing } = params;
  await saveBooksToDb([book]);

  if (existing) {
    return updateUserBook(existing.id, { notes });
  }

  await assertCanAddBook(userId);

  const { data, error } = await supabase
    .from('user_books')
    .upsert(
      {
        user_id: userId,
        book_id: book.google_books_id || book.id,
        status: 'want_to_read',
        notes,
      },
      { onConflict: 'user_id,book_id' }
    )
    .select()
    .single();
  throwIfCoinError(error);
  if (error) throw error;
  return data as UserBook;
}

export async function createPost(params: {
  userId: string;
  content: string;
  type: 'quote' | 'text' | 'review' | 'book_log';
  book?: Book | null;
  bookTitle?: string | null;
}): Promise<void> {
  const { userId, content, type, book, bookTitle } = params;
  if (book) await saveBooksToDb([book]);

  const { error } = await supabase.from('posts').insert({
    user_id: userId,
    book_id: book ? book.google_books_id || book.id : null,
    book_title: book?.title ?? bookTitle ?? null,
    type,
    content,
  });
  if (error) throw error;
}

import { ReadingStatus } from '@/types';

export const ADD_BOOK_COST = 3;
export const SIGNUP_COINS = 100;
export const COMPLETED_REWARD = 2;
export const ABANDONED_REWARD = 1;
export const QUOTE_REWARD = 1;
export const REVIEW_REWARD = 2;

export function coinDeltaForLibraryChange(isNew: boolean, status: ReadingStatus): number {
  let delta = isNew ? -ADD_BOOK_COST : 0;
  if (status === 'completed') delta += COMPLETED_REWARD;
  if (status === 'abandoned') delta += ABANDONED_REWARD;
  return delta;
}

export class InsufficientCoinsError extends Error {
  constructor() {
    super(
      'Coinlerin yetmiyor. Yeni kitap eklemek için önce elindeki kitapları oku; alıntı veya inceleme paylaşarak da coin kazanabilirsin.'
    );
    this.name = 'InsufficientCoinsError';
  }
}

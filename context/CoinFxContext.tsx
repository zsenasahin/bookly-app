import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

type CoinEvent = { id: number; delta: number };

type CoinFxValue = {
  play: (delta: number) => void;
  event: CoinEvent | null;
};

const CoinFxContext = createContext<CoinFxValue | undefined>(undefined);

export function CoinFxProvider({ children }: { children: React.ReactNode }) {
  const [event, setEvent] = useState<CoinEvent | null>(null);

  const play = useCallback((delta: number) => {
    if (!delta) return;
    setEvent({ id: Date.now(), delta });
  }, []);

  const value = useMemo(() => ({ play, event }), [play, event]);

  return <CoinFxContext.Provider value={value}>{children}</CoinFxContext.Provider>;
}

export function useCoinFx() {
  const ctx = useContext(CoinFxContext);
  if (!ctx) throw new Error('useCoinFx must be used within CoinFxProvider');
  return ctx;
}

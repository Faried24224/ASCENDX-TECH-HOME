import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Real official USD -> NGN market rate verified on Dec 20, 2026 via open.er-api.com
const VERIFIED_FALLBACK_RATE = 1390.52;
const VERIFIED_FALLBACK_DATE = '20 Dec 2026, 00:02 UTC';
const FX_API_URL = 'https://open.er-api.com/v6/latest/USD';

type RateStatus = 'loading' | 'live' | 'cached';

interface CurrencyContextValue {
  ngnRate: number;
  status: RateStatus;
  lastUpdated: string;
  refreshRate: () => Promise<void>;
  convertToNgn: (usdAmount: number) => number;
  formatNaira: (usdAmount: number) => string;
  formatRawNaira: (ngnAmount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

const nairaFormatter = new Intl.NumberFormat('en-NG', {
  maximumFractionDigits: 0,
});

function formatTimestamp(utcString?: string): string {
  if (!utcString) return VERIFIED_FALLBACK_DATE;
  const parsed = new Date(utcString);
  if (Number.isNaN(parsed.getTime())) return utcString;
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ngnRate, setNgnRate] = useState<number>(VERIFIED_FALLBACK_RATE);
  const [status, setStatus] = useState<RateStatus>('loading');
  const [lastUpdated, setLastUpdated] = useState<string>(VERIFIED_FALLBACK_DATE);

  const fetchRate = useCallback(async () => {
    setStatus('loading');
    try {
      const response = await fetch(FX_API_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error('FX request failed');
      const data = await response.json();
      const liveRate = Number(data?.rates?.NGN);
      if (Number.isFinite(liveRate) && liveRate > 100) {
        setNgnRate(liveRate);
        setLastUpdated(formatTimestamp(data?.time_last_update_utc));
        setStatus('live');
        return;
      }
      throw new Error('Invalid NGN rate');
    } catch {
      setNgnRate((prev) => (prev > 100 ? prev : VERIFIED_FALLBACK_RATE));
      setLastUpdated(VERIFIED_FALLBACK_DATE);
      setStatus('cached');
    }
  }, []);

  useEffect(() => {
    fetchRate();
  }, [fetchRate]);

  const convertToNgn = useCallback(
    (usdAmount: number) => Math.round(usdAmount * ngnRate),
    [ngnRate]
  );

  const formatRawNaira = useCallback(
    (ngnAmount: number) => `₦${nairaFormatter.format(Math.round(ngnAmount))}`,
    []
  );

  const formatNaira = useCallback(
    (usdAmount: number) => `₦${nairaFormatter.format(Math.round(usdAmount * ngnRate))}`,
    [ngnRate]
  );

  return (
    <CurrencyContext.Provider
      value={{
        ngnRate,
        status,
        lastUpdated,
        refreshRate: fetchRate,
        convertToNgn,
        formatNaira,
        formatRawNaira,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return ctx;
}

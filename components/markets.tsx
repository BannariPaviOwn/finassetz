"use client";

import { formatNum, formatSigned } from "@/lib/format";
import type { MarketsResponse, Quote } from "@/lib/types";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type MarketState = {
  data: MarketsResponse;
  refreshing: boolean;
  refresh: (manual?: boolean) => void;
};

const MarketContext = createContext<MarketState | null>(null);

function useMarkets() {
  const value = useContext(MarketContext);
  if (!value) throw new Error("Market data is unavailable");
  return value;
}

export function MarketProvider({
  initial,
  children,
}: {
  initial: MarketsResponse;
  children: React.ReactNode;
}) {
  const [data, setData] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);

  const busy = useRef(false);

  const refresh = useCallback(async (manual = false) => {
    if (busy.current) return;
    busy.current = true;
    if (manual) setRefreshing(true);
    try {
      const response = await fetch("/api/markets", { cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as MarketsResponse;
      if (next.ok) setData(next);
    } catch {
      /* Keep the last good quote on screen. */
    } finally {
      busy.current = false;
      if (manual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      refresh(false);
    }, 3_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return (
    <MarketContext.Provider value={{ data, refreshing, refresh }}>{children}</MarketContext.Provider>
  );
}

function Spark({ values, up }: { values: number[]; up: boolean }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = 128;
  const height = 40;
  const path = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = max === min ? height / 2 : height - ((value - min) / (max - min)) * (height - 6) - 3;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <path d={path} fill="none" stroke={up ? "#067647" : "#B42318"} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Delta({ quote }: { quote: Quote }) {
  const up = quote.change > 0;
  const flat = quote.change === 0;
  return (
    <span className={flat ? "delta flat" : up ? "delta up" : "delta down"}>
      {formatSigned(quote.change)} ({formatSigned(quote.changePercent)}%)
    </span>
  );
}

export function Ticker() {
  const { data, refreshing, refresh } = useMarkets();

  return (
    <div className="ticker" aria-label="Nifty 50 and Sensex">
      <div className="ticker-track">
        {data.indices.length ? (
          data.indices.map((quote) => (
            <div className="tick tick-index" key={quote.symbol}>
              <span className="tick-name">{quote.shortName === "NIFTY" ? "Nifty 50" : "Sensex"}</span>
              <span className="tick-price">{formatNum(quote.price)}</span>
              <Delta quote={quote} />
              <Spark values={quote.spark} up={quote.change >= 0} />
            </div>
          ))
        ) : (
          <p className="tick-empty">{data.notice}</p>
        )}
      </div>
      <span className="tick-clock">{data.ok ? `${data.updatedAt} IST` : "Quotes unavailable"}</span>
      <button className="tick-refresh" type="button" onClick={() => refresh(true)} disabled={refreshing}>
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M13.2 8a5.2 5.2 0 1 1-1.4-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13.4 2.8 V5.4 H10.8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {refreshing ? "Updating" : "Refresh"}
      </button>
    </div>
  );
}

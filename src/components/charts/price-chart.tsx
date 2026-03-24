"use client";

import { useEffect, useRef } from "react";
import { createChart, type IChartApi, ColorType, CandlestickSeries } from "lightweight-charts";

interface PriceChartProps {
  symbol: string;
  currentPrice: number;
  changePercent: number;
}

// Generate fake historical data based on current price for display purposes
function generateHistoricalData(currentPrice: number, days: number = 90) {
  const data = [];
  const now = new Date();
  let price = currentPrice * (0.8 + Math.random() * 0.2); // Start 80-100% of current

  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const time = date.toISOString().split("T")[0];

    const change = (Math.random() - 0.48) * price * 0.03;
    price = Math.max(price + change, price * 0.5);

    if (i === 0) price = currentPrice;

    data.push({
      time,
      open: price * (1 - Math.random() * 0.01),
      high: price * (1 + Math.random() * 0.02),
      low: price * (1 - Math.random() * 0.02),
      close: price,
    });
  }
  return data;
}

export function PriceChart({ symbol, currentPrice, changePercent }: PriceChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const isPositive = changePercent >= 0;
    const lineColor = isPositive ? "#22c55e" : "#ef4444";

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#71717a",
        fontFamily: "Geist, system-ui, sans-serif",
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.04)" },
        horzLines: { color: "rgba(255,255,255,0.04)" },
      },
      crosshair: {
        vertLine: { labelBackgroundColor: "#27272a" },
        horzLine: { labelBackgroundColor: "#27272a" },
      },
      rightPriceScale: {
        borderColor: "rgba(255,255,255,0.1)",
      },
      timeScale: {
        borderColor: "rgba(255,255,255,0.1)",
        timeVisible: false,
      },
      handleScroll: { vertTouchDrag: false },
    });

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderDownColor: "#ef4444",
      borderUpColor: "#22c55e",
      wickDownColor: "#ef4444",
      wickUpColor: "#22c55e",
    });

    const data = generateHistoricalData(currentPrice);
    candlestickSeries.setData(data);
    chart.timeScale().fitContent();

    chartRef.current = chart;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(chartContainerRef.current);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [symbol, currentPrice, changePercent]);

  return <div ref={chartContainerRef} className="h-full w-full min-h-[300px]" />;
}

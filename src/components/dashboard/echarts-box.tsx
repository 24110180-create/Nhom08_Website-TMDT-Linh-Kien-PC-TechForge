"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

export type EChartsOption = echarts.EChartsCoreOption;

export interface EChartsClickParams {
  componentType: string;
  seriesType?: string;
  seriesName?: string;
  name?: string;
  dataIndex?: number;
  data?: unknown;
  dataType?: string;
}

interface EChartsBoxProps {
  option: EChartsOption;
  className?: string;
  onChartClick?: (params: EChartsClickParams) => void;
}

export function EChartsBox({
  option,
  className = "h-[340px] w-full",
  onChartClick,
}: EChartsBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const clickHandlerRef = useRef(onChartClick);

  useEffect(() => {
    clickHandlerRef.current = onChartClick;
  }, [onChartClick]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el);
    chartRef.current = chart;

    chart.on("click", (params) => {
      clickHandlerRef.current?.(params as unknown as EChartsClickParams);
    });

    const resizeObserver = new ResizeObserver(() => {
      chart.resize();
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.setOption(option, { notMerge: true, lazyUpdate: false });
  }, [option]);

  return <div ref={containerRef} className={className} />;
}

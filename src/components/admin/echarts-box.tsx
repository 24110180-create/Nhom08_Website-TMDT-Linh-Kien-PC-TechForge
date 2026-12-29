"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts";

export default function EChartsBox({
  option,
  height = 320,
  onChartClick,
}: {
  option: echarts.EChartsOption;
  height?: number;
  onChartClick?: (params: { name?: string; seriesName?: string }) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = echarts.init(containerRef.current);
    instanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart) return;
    chart.setOption(option, true);
    chart.off("click");
    if (onChartClick) {
      chart.on("click", (params) => {
        onChartClick({
          name: typeof params.name === "string" ? params.name : undefined,
          seriesName: typeof params.seriesName === "string" ? params.seriesName : undefined,
        });
      });
    }
  }, [option, onChartClick]);

  return <div ref={containerRef} style={{ width: "100%", height }} />;
}

"use client";

import { useEffect, useRef, useState } from "react";
import * as echarts from "echarts";

function buildThemedOption(option: echarts.EChartsOption, isDark: boolean): echarts.EChartsOption {
  const axisColor = isDark ? "#cbd5e1" : "#475569";
  const splitColor = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.06)";
  const tooltipBg = isDark ? "rgba(15, 23, 42, 0.96)" : "rgba(255, 255, 255, 0.98)";
  const tooltipText = isDark ? "#f1f5f9" : "#0f172a";
  const tooltipBorder = isDark ? "rgba(148, 163, 184, 0.25)" : "#e2e8f0";

  return {
    ...option,
    textStyle: {
      ...(option.textStyle ?? {}),
      color: axisColor,
    },
    tooltip: option.tooltip
      ? {
          ...(Array.isArray(option.tooltip) ? option.tooltip[0] : option.tooltip),
          backgroundColor: tooltipBg,
          borderColor: tooltipBorder,
          textStyle: { color: tooltipText, fontSize: 12 },
        }
      : undefined,
    legend: option.legend
      ? {
          ...(Array.isArray(option.legend) ? option.legend[0] : option.legend),
          textStyle: {
            color: axisColor,
            fontSize: 11,
            ...((!Array.isArray(option.legend) && option.legend.textStyle) || {}),
          },
        }
      : undefined,
    xAxis: option.xAxis
      ? Array.isArray(option.xAxis)
        ? option.xAxis.map((ax) => ({
            ...ax,
            axisLabel: { color: axisColor, ...((ax as { axisLabel?: object }).axisLabel ?? {}) },
            splitLine: { lineStyle: { color: splitColor } },
          }))
        : {
            ...option.xAxis,
            axisLabel: {
              color: axisColor,
              ...((option.xAxis as { axisLabel?: object }).axisLabel ?? {}),
            },
            splitLine: { lineStyle: { color: splitColor } },
          }
      : undefined,
    yAxis: option.yAxis
      ? Array.isArray(option.yAxis)
        ? option.yAxis.map((ax) => ({
            ...ax,
            axisLabel: { color: axisColor, ...((ax as { axisLabel?: object }).axisLabel ?? {}) },
            splitLine: { lineStyle: { color: splitColor } },
          }))
        : {
            ...option.yAxis,
            axisLabel: {
              color: axisColor,
              ...((option.yAxis as { axisLabel?: object }).axisLabel ?? {}),
            },
            splitLine: { lineStyle: { color: splitColor } },
          }
      : undefined,
    series: Array.isArray(option.series)
      ? option.series.map((s) => {
          if (s.type === "funnel") {
            return {
              ...s,
              label: {
                ...(s.label ?? {}),
                color: isDark ? "#f1f5f9" : "#0f172a",
              },
            };
          }
          if (s.type === "graph") {
            return {
              ...s,
              label: {
                ...(s.label ?? {}),
                color: isDark ? "#e2e8f0" : "#0f172a",
              },
            };
          }
          return s;
        })
      : option.series,
  } as echarts.EChartsOption;
}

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
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    const t = setTimeout(sync, 0);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      clearTimeout(t);
      mo.disconnect();
    };
  }, []);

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
    chart.setOption(buildThemedOption(option, isDark), true);
    chart.off("click");
    if (onChartClick) {
      chart.on("click", (params) => {
        onChartClick({
          name: typeof params.name === "string" ? params.name : undefined,
          seriesName: typeof params.seriesName === "string" ? params.seriesName : undefined,
        });
      });
    }
  }, [option, isDark, onChartClick]);

  return <div ref={containerRef} style={{ width: "100%", height }} />;
}

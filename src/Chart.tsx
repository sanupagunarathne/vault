import { grouped } from "./Dashboard";
import type { Entry } from "./data";
import type { Money } from "./ledger";
import { useEffect, useRef } from "react";
import { init, use } from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
use([BarChart, GridComponent, TooltipComponent, CanvasRenderer]);
export default function Chart({
  rows,
  money,
  values,
}: {
  values?: [string, bigint][];
  rows: Entry[];
  money: Money;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = init(ref.current!),
      data = values ?? grouped(rows, (r) => r.day);
    const axis = { axisLabel: { color: "#abc0cf" } };
    chart.setOption({
      animation: false,
      grid: { left: 58, right: 18, top: 15, bottom: 30 },
      tooltip: {
        renderMode: "richText",
        formatter: (p: { dataIndex: number }) => money(data[p.dataIndex][1]),
      },
      xAxis: {
        ...axis,
        type: "category",
        data: data.map(([k]) => (values ? k : k.slice(5))),
      },
      yAxis: {
        ...axis,
        type: "value",
        splitLine: { lineStyle: { color: "#8393a622" } },
      },
      series: [
        {
          type: "bar",
          barMaxWidth: 32,
          itemStyle: {
            borderRadius: 5,
            color: getComputedStyle(ref.current!).getPropertyValue("--accent"),
          },
          data: data.map(([, v]) => Number(v) / 100),
        },
      ],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [rows, money, values]);
  return <div ref={ref} style={{ height: 215 }} />;
}

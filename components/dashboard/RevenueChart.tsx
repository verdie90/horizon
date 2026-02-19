"use client";

import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export default function RevenueChart() {
  const { theme, resolvedTheme } = useTheme();

  const isDark = resolvedTheme === "dark";
  const textColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "#1e293b" : "#f1f5f9";

  const series = [
    {
      name: "Pendapatan",
      data: [31000, 40000, 28000, 51000, 42000, 109000, 100000, 76000, 87000, 95000, 132000, 180000],
    },
    {
      name: "Target",
      data: [60000, 80000, 75000, 90000, 80000, 120000, 110000, 95000, 100000, 115000, 150000, 200000],
    },
  ];

  const options: ApexCharts.ApexOptions = {
    chart: {
      type: "area",
      toolbar: { show: false },
      background: "transparent",
      fontFamily: "Inter, sans-serif",
    },
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 2 },
    fill: {
      type: "gradient",
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.3,
        opacityTo: 0.05,
      },
    },
    colors: ["#6366f1", "#94a3b8"],
    xaxis: {
      categories: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
      labels: { style: { colors: textColor } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: textColor },
        formatter: (v) => `${(v / 1000).toFixed(0)}K`,
      },
    },
    grid: { borderColor: gridColor, strokeDashArray: 4 },
    legend: { labels: { colors: textColor } },
    tooltip: {
      theme: isDark ? "dark" : "light",
      y: { formatter: (v) => `Rp ${v.toLocaleString("id-ID")}` },
    },
  };

  if (!theme) return (
    <Card>
      <Skeleton height={300} className="w-full" />
    </Card>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pendapatan Bulanan</CardTitle>
        <span className="text-xs text-muted-foreground">Tahun 2026</span>
      </CardHeader>
      <ReactApexChart options={options} series={series} type="area" height={280} />
    </Card>
  );
}

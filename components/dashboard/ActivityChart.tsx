"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export default function ActivityChart() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = theme === "dark";
  const textColor = isDark ? "#94a3b8" : "#64748b";

  const series = [44, 55, 13, 43];

  const options: ApexCharts.ApexOptions = {
    chart: { type: "donut", background: "transparent", fontFamily: "Inter, sans-serif" },
    labels: ["Leads Baru", "Dikualifikasi", "Negosiasi", "Menang"],
    colors: ["#6366f1", "#8b5cf6", "#f59e0b", "#10b981"],
    legend: {
      position: "bottom",
      labels: { colors: textColor },
    },
    dataLabels: { enabled: false },
    plotOptions: {
      pie: {
        donut: {
          size: "70%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Total",
              color: textColor,
              fontSize: "14px",
            },
          },
        },
      },
    },
    tooltip: { theme: isDark ? "dark" : "light" },
  };

  if (!mounted) return (
    <Card>
      <Skeleton height={300} className="w-full" />
    </Card>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Status Pipeline</CardTitle>
      </CardHeader>
      <ReactApexChart options={options} series={series} type="donut" height={280} />
    </Card>
  );
}

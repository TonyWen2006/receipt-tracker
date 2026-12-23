"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ScanLine, ArrowRight } from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { listExpenses } from "@/lib/supabase/expenses";
import {
  formatMoney,
  type Expense,
  type ExpenseCategory,
} from "@/lib/types/expense";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Period = "month" | "30d" | "all";

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  food: "#f97316", // orange-500
  shopping: "#6366f1", // indigo-500
  transport: "#0ea5e9", // sky-500
  utilities: "#eab308", // yellow-500
  entertainment: "#ec4899", // pink-500
  housing: "#10b981", // emerald-500
  health: "#14b8a6", // teal-500
  other: "#64748b", // slate-500
};

const CATEGORY_BADGE_STYLES: Record<ExpenseCategory, string> = {
  food: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900",
  shopping:
    "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900",
  transport:
    "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900",
  utilities:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900",
  entertainment:
    "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-900",
  housing:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
  health:
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-900",
  other:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700",
};

export default function DashboardPage() {
  const { t } = useI18n();
  const [period, setPeriod] = useState<Period>("month");
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const startDate = getStartDateForPeriod(period);
        const data = await listExpenses({ startDate });
        if (active) setExpenses(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [period]);

  const currencyTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) {
      map.set(e.currency, (map.get(e.currency) ?? 0) + e.total_amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const primaryCurrency = currencyTotals[0]?.[0] ?? "HKD";
  const totalAmount = useMemo(
    () => expenses.reduce((sum, e) => sum + e.total_amount, 0),
    [expenses]
  );
  const avgAmount = expenses.length > 0 ? totalAmount / expenses.length : 0;

  const categoryData = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of expenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + e.total_amount);
    }
    return Array.from(map.entries())
      .map(([cat, value]) => ({
        key: cat,
        name: t.categories[cat],
        value: Number(value.toFixed(2)),
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses, t.categories]);

  const dailyData = useMemo(() => {
    const map = new Map<string, Record<string, number | string>>();
    for (const e of expenses) {
      const day = e.transaction_date;
      const entry = map.get(day) ?? { date: day.slice(5) };
      entry[e.category] = Number(
        ((Number(entry[e.category]) || 0) + e.total_amount).toFixed(2)
      );
      map.set(day, entry);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([, row]) => row);
  }, [expenses]);

  const activeCategories = useMemo(
    () => categoryData.map((c) => c.key),
    [categoryData]
  );

  const periods: { id: Period; label: string }[] = [
    { id: "month", label: t.dashboard.periodMonth },
    { id: "30d", label: t.dashboard.period30d },
    { id: "all", label: t.dashboard.periodAll },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Period Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t.dashboard.title}
        </h1>

        <div className="inline-flex rounded-lg border border-border p-0.5 bg-secondary/50 self-start">
          {periods.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                period === p.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-72 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        </div>
      ) : expenses.length === 0 ? (
        <Card className="border-border shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <h2 className="text-base font-semibold">
              {t.dashboard.emptyTitle}
            </h2>
            <p className="max-w-xs text-xs text-muted-foreground">
              {t.dashboard.emptyDesc}
            </p>
            <Button asChild className="mt-2 gap-1.5">
              <Link href="/scan">
                <ScanLine className="h-4 w-4" />
                {t.dashboard.scanNow}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-border shadow-none py-4 gap-1 border-t-2 border-t-orange-500">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {t.dashboard.totalSpend}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {currencyTotals.length <= 1 ? (
                  <p className="text-2xl font-bold font-mono tracking-tight">
                    {formatMoney(totalAmount, primaryCurrency)}
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {currencyTotals.map(([curr, amt]) => (
                      <p
                        key={curr}
                        className="text-lg font-bold font-mono tracking-tight"
                      >
                        {formatMoney(amt, curr)}
                      </p>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border shadow-none py-4 gap-1 border-t-2 border-t-indigo-500">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {t.dashboard.receiptCount}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold font-mono tracking-tight">
                  {expenses.length}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border shadow-none py-4 gap-1 border-t-2 border-t-emerald-500">
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {t.dashboard.avgPerReceipt}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold font-mono tracking-tight">
                  {formatMoney(avgAmount, primaryCurrency)}
                </p>
              </CardContent>
            </Card>
          </div>

          {currencyTotals.length > 1 && (
            <p className="text-xs text-muted-foreground">
              * {t.dashboard.multiCurrencyNote}
            </p>
          )}

          {/* Charts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Donut Chart */}
            <Card className="border-border shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">
                  {t.dashboard.categoryBreakdown}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={80}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {categoryData.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={CATEGORY_COLORS[entry.key]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) =>
                          formatMoney(Number(val), primaryCurrency)
                        }
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #e4e4e7",
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Legend */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  {categoryData.map((entry) => {
                    const pct =
                      totalAmount > 0
                        ? ((entry.value / totalAmount) * 100).toFixed(0)
                        : "0";
                    return (
                      <div
                        key={entry.key}
                        className="flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: CATEGORY_COLORS[entry.key],
                            }}
                          />
                          <span className="truncate">{entry.name}</span>
                        </div>
                        <span className="font-mono text-muted-foreground">
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Daily Stacked Bar Chart */}
            <Card className="border-border shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">
                  {t.dashboard.dailyTrend}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dailyData}
                      margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e4e4e7"
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#71717a" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#71717a" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val, name) => [
                          formatMoney(Number(val), primaryCurrency),
                          t.categories[name as ExpenseCategory] ?? String(name),
                        ]}
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #e4e4e7",
                          fontSize: 12,
                        }}
                      />
                      {activeCategories.map((cat, idx) => (
                        <Bar
                          key={cat}
                          dataKey={cat}
                          stackId="spend"
                          fill={CATEGORY_COLORS[cat]}
                          radius={
                            idx === activeCategories.length - 1
                              ? [4, 4, 0, 0]
                              : [0, 0, 0, 0]
                          }
                          maxBarSize={32}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Expenses */}
          <Card className="border-border shadow-none">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-semibold">
                {t.dashboard.recentExpenses}
              </CardTitle>
              <Link
                href="/expenses"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                {t.dashboard.viewAll}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {expenses.slice(0, 5).map((e) => (
                <Link
                  key={e.id}
                  href="/expenses"
                  className="flex items-center justify-between px-6 py-3 hover:bg-secondary/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {e.merchant_name}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px]",
                          CATEGORY_BADGE_STYLES[e.category]
                        )}
                      >
                        {t.categories[e.category]}
                      </Badge>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      {e.transaction_date}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold shrink-0">
                    {formatMoney(e.total_amount, e.currency)}
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function getStartDateForPeriod(period: Period): string | undefined {
  if (period === "all") return undefined;
  const now = new Date();
  if (period === "month") {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}-01`;
  }
  const past = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
  const y = past.getFullYear();
  const m = String(past.getMonth() + 1).padStart(2, "0");
  const d = String(past.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

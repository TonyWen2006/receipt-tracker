"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  X,
  Trash2,
  ScanLine,
  Loader2,
  ReceiptText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ExpenseForm,
  type ExpenseFormValues,
} from "@/components/expenses/ExpenseForm";
import {
  deleteExpense,
  getReceiptSignedUrl,
  listExpenses,
  updateExpense,
} from "@/lib/supabase/expenses";
import {
  EXPENSE_CATEGORIES,
  formatMoney,
  type Expense,
} from "@/lib/types/expense";
import { useI18n } from "@/lib/i18n";

export default function ExpensesPage() {
  const { t } = useI18n();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Selected expense for detail/edit drawer
  const [selected, setSelected] = useState<Expense | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listExpenses({
        search,
        category,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setExpenses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  }, [search, category, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchExpenses();
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchExpenses]);

  const openDetail = async (expense: Expense) => {
    setSelected(expense);
    setDrawerError(null);
    setSignedUrl(null);

    if (expense.receipt_image_path) {
      setLoadingImage(true);
      const url = await getReceiptSignedUrl(expense.receipt_image_path);
      setSignedUrl(url);
      setLoadingImage(false);
    }
  };

  const closeDetail = () => {
    setSelected(null);
    setSignedUrl(null);
    setDrawerError(null);
  };

  const handleUpdate = async (values: ExpenseFormValues) => {
    if (!selected) return;
    setSaving(true);
    setDrawerError(null);
    try {
      const updated = await updateExpense(selected.id, {
        ...values,
        status: "confirmed",
      });
      setExpenses((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      closeDetail();
    } catch (err) {
      setDrawerError(
        err instanceof Error ? err.message : "Failed to update expense."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm(t.expenses.confirmDelete)) return;

    setDeleting(true);
    setDrawerError(null);
    try {
      await deleteExpense(selected.id, selected.receipt_image_path);
      setExpenses((prev) => prev.filter((item) => item.id !== selected.id));
      closeDetail();
    } catch (err) {
      setDrawerError(
        err instanceof Error ? err.message : "Failed to delete expense."
      );
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
    setStartDate("");
    setEndDate("");
  };

  const hasFilters = Boolean(
    search || category !== "all" || startDate || endDate
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t.expenses.title}
        </h1>
        <Button asChild size="sm" className="gap-1.5">
          <Link href="/scan">
            <ScanLine className="h-4 w-4" />
            {t.nav.scan}
          </Link>
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="border-border shadow-none">
        <CardContent className="pt-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.expenses.searchPlaceholder}
              className="pl-9"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.expenses.allCategories}</SelectItem>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {t.categories[cat]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label={t.expenses.startDate}
            />

            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label={t.expenses.endDate}
            />
          </div>

          {hasFilters && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-7 text-xs text-muted-foreground"
              >
                {t.expenses.reset}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* Expense List */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-18 w-full rounded-lg" />
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <Card className="border-border shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <ReceiptText className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t.expenses.empty}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card overflow-hidden">
          {expenses.map((expense) => (
            <button
              key={expense.id}
              type="button"
              onClick={() => void openDetail(expense)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-secondary/60"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium text-sm">
                    {expense.merchant_name}
                  </span>
                  <Badge variant="secondary" className="shrink-0 text-[11px]">
                    {t.categories[expense.category]}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span className="font-mono">{expense.transaction_date}</span>
                  {expense.items.length > 0 && (
                    <span>
                      ·{" "}
                      {t.expenses.itemsCount.replace(
                        "{count}",
                        String(expense.items.length)
                      )}
                    </span>
                  )}
                  {expense.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="text-foreground/70">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="shrink-0 text-right font-mono text-sm font-semibold">
                {formatMoney(expense.total_amount, expense.currency)}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Slide-over Detail & Edit Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
          onClick={closeDetail}
        >
          <div
            className="h-full w-full max-w-lg overflow-y-auto border-l border-border bg-background p-5 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-semibold">
                {t.expenses.detailTitle}
              </h2>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={closeDetail}
                aria-label={t.expenses.close}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {selected.receipt_image_path && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  {t.expenses.receiptImage}
                </p>
                {loadingImage ? (
                  <div className="flex h-40 items-center justify-center rounded-lg border border-border bg-secondary text-xs text-muted-foreground gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.expenses.loadingImage}
                  </div>
                ) : signedUrl ? (
                  <a
                    href={signedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-lg border border-border bg-secondary"
                  >
                    <img
                      src={signedUrl}
                      alt={selected.merchant_name}
                      className="max-h-64 w-full object-contain"
                    />
                  </a>
                ) : null}
              </div>
            )}

            {drawerError && (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                {drawerError}
              </div>
            )}

            <ExpenseForm
              key={selected.id}
              initialValues={{
                merchant_name: selected.merchant_name,
                transaction_date: selected.transaction_date,
                total_amount: selected.total_amount,
                currency: selected.currency,
                category: selected.category,
                items: selected.items,
                notes: selected.notes,
                tags: selected.tags,
              }}
              submitLabel={t.expenses.saveChanges}
              isSubmitting={saving || deleting}
              onSubmit={handleUpdate}
              extraActions={
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDelete}
                  disabled={saving || deleting}
                  className="h-10 gap-1.5 text-destructive hover:text-destructive border-destructive/30"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  {t.expenses.deleteBtn}
                </Button>
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

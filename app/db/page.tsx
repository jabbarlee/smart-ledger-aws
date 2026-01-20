'use client';

import { useEffect, useState } from 'react';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

interface Expense {
  [key: string]: string | number | boolean | null | undefined | Record<string, unknown>;
}

// Category color mapping
const categoryColors: Record<string, string> = {
  food: 'bg-orange-100 text-orange-800 hover:bg-orange-200',
  transport: 'bg-blue-100 text-blue-800 hover:bg-blue-200',
  entertainment: 'bg-purple-100 text-purple-800 hover:bg-purple-200',
  utilities: 'bg-green-100 text-green-800 hover:bg-green-200',
  shopping: 'bg-pink-100 text-pink-800 hover:bg-pink-200',
  health: 'bg-red-100 text-red-800 hover:bg-red-200',
  education: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200',
  travel: 'bg-cyan-100 text-cyan-800 hover:bg-cyan-200',
  business: 'bg-gray-100 text-gray-800 hover:bg-gray-200',
  other: 'bg-slate-100 text-slate-800 hover:bg-slate-200',
};

export default function DatabasePage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/expenses');
      const result = await response.json();

      if (result.success) {
        setExpenses(result.data);
      } else {
        setError(result.error || 'Failed to fetch expenses');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const formatValue = (value: string | number | boolean | null | undefined | Record<string, unknown>): string => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };

  const getCategoryColor = (category: string): string => {
    const categoryLower = String(category || '').toLowerCase();
    return categoryColors[categoryLower] || categoryColors.other;
  };

  const formatDate = (date: string | number | boolean | null | undefined | Record<string, unknown>): string => {
    if (!date) return '-';
    const dateStr = String(date);
    return dateStr.substring(0, 4);
  };

  const handleRowClick = (expense: Expense) => {
    setSelectedExpense(expense);
    setIsModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
          <p className="mt-4 text-gray-600">Loading expenses...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
            <svg
              className="w-6 h-6 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-center text-gray-800 mb-2">
            Error Loading Data
          </h2>
          <p className="text-center text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchExpenses}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Expenses Database
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Total records: {expenses.length}
                </p>
              </div>
              <button
                onClick={fetchExpenses}
                className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            {expenses.length === 0 ? (
              <div className="text-center py-12">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">
                  No expenses found
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  The Expenses table is empty.
                </p>
              </div>
            ) : (
              <Table>
                <TableCaption>
                  A list of all expenses from DynamoDB
                </TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold">Vendor</TableHead>
                    <TableHead className="font-semibold">Category</TableHead>
                    <TableHead className="font-semibold">Amount</TableHead>
                    <TableHead className="font-semibold">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((expense, index) => (
                    <TableRow 
                      key={index}
                      onClick={() => handleRowClick(expense)}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-medium">
                        {formatValue(expense.Vendor || expense.vendor)}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          className={getCategoryColor(
                            String(expense.Category || expense.category || 'other')
                          )}
                        >
                          {formatValue(expense.Category || expense.category)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold">
                        ${formatValue(expense.Amount || expense.amount)}
                      </TableCell>
                      <TableCell>
                        {formatDate(expense.Date || expense.date)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      </div>

      {/* Transaction Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              Transaction Details
            </DialogTitle>
            <DialogDescription>
              Complete information about this expense
            </DialogDescription>
          </DialogHeader>
          
          {selectedExpense && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(selectedExpense).map(([key, value]) => (
                  <div 
                    key={key} 
                    className="bg-gray-50 p-4 rounded-lg border border-gray-200"
                  >
                    <div className="text-sm font-semibold text-gray-600 uppercase tracking-wide mb-1">
                      {key}
                    </div>
                    <div className="text-base text-gray-900">
                      {key.toLowerCase() === 'category' ? (
                        <Badge className={getCategoryColor(String(value || 'other'))}>
                          {formatValue(value)}
                        </Badge>
                      ) : (
                        formatValue(value)
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

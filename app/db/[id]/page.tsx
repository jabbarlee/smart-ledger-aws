'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
  groceries: 'bg-lime-100 text-lime-800 hover:bg-lime-200',
  dining: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
  income: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200',
};

// Chart colors for pie chart
const chartColors: Record<string, string> = {
  food: '#fb923c',
  transport: '#60a5fa',
  entertainment: '#c084fc',
  utilities: '#4ade80',
  shopping: '#f472b6',
  health: '#f87171',
  education: '#818cf8',
  travel: '#22d3ee',
  business: '#9ca3af',
  other: '#94a3b8',
  groceries: '#84cc16',
  dining: '#f59e0b',
  income: '#10b981',
};

export default function StatementPage() {
  const params = useParams();
  const router = useRouter();
  const statementId = params.id as string;
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [amountRange, setAmountRange] = useState<number[]>([0, 10000]);
  const [maxAmount, setMaxAmount] = useState<number>(10000);
  
  // View toggle
  const [isChartView, setIsChartView] = useState(false);
  
  // Polling states
  const [isPolling, setIsPolling] = useState(false);
  const [newItemsCount, setNewItemsCount] = useState(0);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const uploadTimestampRef = useRef<number>(0);
  const pollingStartTimeRef = useRef<number>(0);
  const initialCountRef = useRef<number>(0);

  useEffect(() => {
    // Check if we just uploaded a file
    const uploadTimestamp = sessionStorage.getItem('uploadTimestamp');
    
    if (uploadTimestamp) {
      uploadTimestampRef.current = parseInt(uploadTimestamp, 10);
      sessionStorage.removeItem('uploadTimestamp');
      sessionStorage.removeItem('uploadFileKey');
      
      // Start polling for new items
      setIsPolling(true);
    }
    
    fetchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statementId]);

  useEffect(() => {
    if (isPolling) {
      startPolling();
    }
    
    return () => {
      stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPolling]);

  const startPolling = () => {
    pollingStartTimeRef.current = Date.now();
    initialCountRef.current = expenses.length;
    
    const poll = async () => {
      try {
        // Stop polling after 30 seconds
        const elapsedTime = Date.now() - pollingStartTimeRef.current;
        if (elapsedTime > 30000) {
          stopPolling();
          setIsPolling(false);
          return;
        }

        const response = await fetch('/api/expenses');
        const result = await response.json();

        if (result.success) {
          // Filter to only this statement
          const statementExpenses = result.data.filter((exp: Expense) => {
            const expStatementId = String(exp.StatementId || exp.statementId || exp.RawJobId || '');
            return expStatementId === statementId;
          });
          
          setExpenses(statementExpenses);
          
          // Calculate new items count
          const newCount = statementExpenses.length - initialCountRef.current;
          setNewItemsCount(Math.max(0, newCount));
          
          // Update max amount for slider
          const amounts = statementExpenses.map((exp: Expense) => 
            parseFloat(String(exp.Amount || exp.amount || 0))
          );
          const max = Math.max(...amounts, 10000);
          setMaxAmount(Math.ceil(max));
          setAmountRange([0, Math.ceil(max)]);
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    // Poll immediately, then every 2 seconds
    poll();
    pollingIntervalRef.current = setInterval(poll, 2000);
  };

  const stopPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/expenses');
      const result = await response.json();

      if (result.success) {
        // Filter to only this statement
        const statementExpenses = result.data.filter((exp: Expense) => {
          const expStatementId = String(exp.StatementId || exp.statementId || exp.RawJobId || '');
          return expStatementId === statementId;
        });
        
        setExpenses(statementExpenses);
        initialCountRef.current = statementExpenses.length;
        
        // Calculate max amount for slider
        const amounts = statementExpenses.map((exp: Expense) => 
          parseFloat(String(exp.Amount || exp.amount || 0))
        );
        const max = Math.max(...amounts, 10000);
        setMaxAmount(Math.ceil(max));
        setAmountRange([0, Math.ceil(max)]);
      } else {
        setError(result.error || 'Failed to fetch expenses');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set<string>();
    expenses.forEach((exp) => {
      const cat = String(exp.Category || exp.category || 'other').toLowerCase();
      cats.add(cat);
    });
    return Array.from(cats).sort();
  }, [expenses]);

  // Filter expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const category = String(expense.Category || expense.category || 'other').toLowerCase();
      const amount = parseFloat(String(expense.Amount || expense.amount || 0));
      
      const categoryMatch = selectedCategory === 'all' || category === selectedCategory;
      const amountMatch = amount >= amountRange[0] && amount <= amountRange[1];
      
      return categoryMatch && amountMatch;
    });
  }, [expenses, selectedCategory, amountRange]);

  // Calculate category spending for chart
  const categorySpending = useMemo(() => {
    const spending: Record<string, number> = {};
    
    filteredExpenses.forEach((expense) => {
      const category = String(expense.Category || expense.category || 'other').toLowerCase();
      const amount = parseFloat(String(expense.Amount || expense.amount || 0));
      spending[category] = (spending[category] || 0) + amount;
    });
    
    return Object.entries(spending).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: parseFloat(value.toFixed(2)),
      color: chartColors[name] || chartColors.other,
    }));
  }, [filteredExpenses]);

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
    return dateStr.substring(0, 10);
  };

  const handleRowClick = (expense: Expense) => {
    setSelectedExpense(expense);
    setIsModalOpen(true);
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setAmountRange([0, maxAmount]);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
          <p className="mt-4 text-gray-600">Loading statement...</p>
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
        {/* Processing Banner */}
        {isPolling && (
          <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  <svg
                    className="w-5 h-5 text-blue-600 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-blue-900">
                    Processing your statement...
                  </p>
                  <p className="text-xs text-blue-700">
                    New expenses will appear automatically as they&apos;re processed
                    {newItemsCount > 0 && ` • ${newItemsCount} new expense${newItemsCount === 1 ? '' : 's'} added`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  stopPolling();
                  setIsPolling(false);
                }}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Stop
              </button>
            </div>
          </div>
        )}
        
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <button
                    onClick={() => router.push('/db')}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 19l-7-7m0 0l7-7m-7 7h18"
                      />
                    </svg>
                  </button>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Statement Details
                  </h1>
                </div>
                <p className="mt-1 text-sm text-gray-600 ml-9">
                  Showing {filteredExpenses.length} of {expenses.length} expenses
                </p>
              </div>
              <div className="flex items-center gap-4">
                {/* View Toggle */}
                <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-md">
                  <svg
                    className={`w-5 h-5 ${!isChartView ? 'text-blue-600' : 'text-gray-400'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  <Switch
                    checked={isChartView}
                    onCheckedChange={setIsChartView}
                  />
                  <svg
                    className={`w-5 h-5 ${isChartView ? 'text-blue-600' : 'text-gray-400'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
                    />
                  </svg>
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
          </div>

          {/* Filters */}
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Category Filter */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Filter by Category
                </label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Amount Range Filter */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Amount Range: ${amountRange[0]} - ${amountRange[1]}
                </label>
                <Slider
                  min={0}
                  max={maxAmount}
                  step={10}
                  value={amountRange}
                  onValueChange={setAmountRange}
                  className="w-full"
                />
              </div>
            </div>

            {/* Reset Filters Button */}
            <div className="mt-4 flex justify-end">
              <button
                onClick={resetFilters}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Reset Filters
              </button>
            </div>
          </div>

          {/* Content Area */}
          <div className="p-6">
            {filteredExpenses.length === 0 ? (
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
                  {isPolling ? 'Waiting for expenses to be processed...' : 'Try adjusting your filters to see more results.'}
                </p>
              </div>
            ) : isChartView ? (
              /* Chart View */
              <div className="space-y-6">
                <div className="text-center">
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    Spending by Category
                  </h2>
                  <p className="text-sm text-gray-600">
                    Total: ${categorySpending.reduce((sum, cat) => sum + cat.value, 0).toFixed(2)}
                  </p>
                </div>
                <ResponsiveContainer width="100%" height={500}>
                  <PieChart>
                    <Pie
                      data={categorySpending}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                      outerRadius={150}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {categorySpending.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => `$${value.toFixed(2)}`}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                
                {/* Category Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                  {categorySpending.map((cat) => (
                    <div 
                      key={cat.name}
                      className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <Badge className={getCategoryColor(cat.name.toLowerCase())}>
                          {cat.name}
                        </Badge>
                        <div 
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                      </div>
                      <div className="mt-2">
                        <p className="text-2xl font-bold text-gray-900">
                          ${cat.value.toFixed(2)}
                        </p>
                        <p className="text-sm text-gray-500">
                          {filteredExpenses.filter(e => 
                            String(e.Category || e.category || 'other').toLowerCase() === cat.name.toLowerCase()
                          ).length} transactions
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Table View */
              <Table>
                <TableCaption>
                  Expenses from this statement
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
                  {filteredExpenses.map((expense, index) => (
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

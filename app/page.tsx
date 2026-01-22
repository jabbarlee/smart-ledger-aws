'use client';

import { useCallback, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { Badge } from '@/components/ui/badge';

type UploadState = 'idle' | 'uploading' | 'error';

interface Statement {
  id: string;
  count: number;
  total: number;
}

export default function Home() {
  const router = useRouter();
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [statements, setStatements] = useState<Statement[]>([]);
  const [loadingStatements, setLoadingStatements] = useState(true);

  useEffect(() => {
    fetchStatements();
  }, []);

  const fetchStatements = async () => {
    try {
      setLoadingStatements(true);
      const response = await fetch('/api/expenses');
      const result = await response.json();

      if (result.success) {
        // Group expenses by statement ID
        const statementMap = new Map<string, { count: number; total: number }>();
        
        result.data.forEach((expense: Record<string, unknown>) => {
          const statementId = String(expense.StatementId || expense.statementId || expense.RawJobId || '');
          if (statementId) {
            const existing = statementMap.get(statementId) || { count: 0, total: 0 };
            const amount = parseFloat(String(expense.Amount || expense.amount || 0));
            statementMap.set(statementId, {
              count: existing.count + 1,
              total: existing.total + amount,
            });
          }
        });

        // Convert to array and sort by ID (most recent first)
        const statementList = Array.from(statementMap.entries())
          .map(([id, data]) => ({ id, ...data }))
          .sort((a, b) => b.id.localeCompare(a.id));

        setStatements(statementList);
      }
    } catch (err) {
      console.error('Error fetching statements:', err);
    } finally {
      setLoadingStatements(false);
    }
  };

  const uploadFile = useCallback(async (file: File) => {
    try {
      setUploadState('uploading');
      setUploadProgress(0);
      setError(null);
      setUploadedFileName(file.name);

      const formData = new FormData();
      formData.append('file', file);

      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Upload failed');
      }

      // Store upload timestamp and file key in sessionStorage for the db page to use
      // Note: The actual StatementId will be the Textract jobId set by Lambda
      sessionStorage.setItem('uploadTimestamp', result.uploadedAt.toString());
      sessionStorage.setItem('uploadFileKey', result.fileKey);
      
      // Navigate to database page immediately
      setTimeout(() => {
        router.push('/db');
      }, 500);

    } catch (err) {
      setUploadState('error');
      setError(err instanceof Error ? err.message : 'Failed to upload file');
      setUploadProgress(0);
    }
  }, [router]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      uploadFile(acceptedFiles[0]);
    }
  }, [uploadFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
    disabled: uploadState === 'uploading',
  });

  const handleReset = () => {
    setUploadState('idle');
    setUploadProgress(0);
    setError(null);
    setUploadedFileName('');
  };

  const handleViewResults = () => {
    router.push('/db');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Smart Ledger
          </h1>
          <p className="text-xl text-gray-600">
            Upload your receipts and let AI do the rest
          </p>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {uploadState === 'idle' && (
            <div className="p-12">
              <div
                {...getRootProps()}
                className={`border-3 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
                  isDragActive
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                }`}
              >
                <input {...getInputProps()} />
                <svg
                  className="mx-auto h-16 w-16 text-gray-400 mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                  {isDragActive ? 'Drop your receipt here' : 'Upload Receipt'}
                </h3>
                <p className="text-gray-600 mb-4">
                  Drag and drop your receipt, or click to browse
                </p>
                <p className="text-sm text-gray-500">
                  Supports JPG, PNG, and PDF files up to 10MB
                </p>
              </div>
            </div>
          )}

          {uploadState === 'uploading' && (
            <div className="p-12">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
                  <svg
                    className="w-8 h-8 text-blue-600 animate-spin"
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
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                  Uploading Receipt
                </h3>
                <p className="text-gray-600 mb-6">{uploadedFileName}</p>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-sm text-gray-500">{uploadProgress}% complete</p>
                <p className="text-sm text-gray-600 mt-4">
                  You&apos;ll be redirected to view results shortly...
                </p>
              </div>
            </div>
          )}

          {uploadState === 'error' && (
            <div className="p-12">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                  <svg
                    className="w-8 h-8 text-red-600"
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
                <h3 className="text-2xl font-semibold text-gray-900 mb-2">
                  Upload Failed
                </h3>
                <p className="text-gray-600 mb-6">{error}</p>
                <button
                  onClick={handleReset}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Statements List */}
        {!loadingStatements && statements.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              Your Statements
            </h2>
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
              <div className="divide-y divide-gray-200">
                {statements.map((statement, index) => (
                  <div
                    key={statement.id}
                    onClick={() => router.push(`/db/${statement.id}`)}
                    className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <svg
                              className="w-6 h-6 text-blue-600"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                              />
                            </svg>
                          </div>
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            Statement {statements.length - index}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {statement.count} expense{statement.count === 1 ? '' : 's'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-2xl font-bold text-gray-900">
                            ${statement.total.toFixed(2)}
                          </p>
                          <Badge className="bg-blue-100 text-blue-800 mt-1">
                            Total
                          </Badge>
                        </div>
                        <svg
                          className="w-6 h-6 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Info Section */}
        <div className="mt-12 text-center">
          <p className="text-gray-600 mb-4">
            {statements.length > 0 ? 'Want to see all expenses together?' : 'Already have expenses in the database?'}
          </p>
          <button
            onClick={handleViewResults}
            className="text-blue-600 hover:text-blue-700 font-semibold underline"
          >
            View All Expenses
          </button>
        </div>
      </div>
    </div>
  );
}

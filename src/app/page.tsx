'use client';

import { useState, useEffect } from 'react';
import ProductTable from './Components/productsData/ProductTable';
import Card, { CardHeader, CardContent } from './Components/ui/Card';
import { Product } from '@/src/types';
import { api } from '@/src/services/api';

// SVG icons
const PackageIcon = () => (
  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
);

const TrendingUpIcon = () => (
  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
);

const AlertTriangleIcon = () => (
  <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

export default function Dashboard() {
  const [stats, setStats] = useState({ totalProducts: 0, averageScore: 0, attentionCount: 0 });
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [statsResponse, productsResponse] = await Promise.all([
          api.get('/products/stats'),
          api.get('/products?limit=5&sortField=createdAt&sortDir=desc')
        ]);

        if (statsResponse.data?.success) {
          setStats(statsResponse.data.data);
        }

        if (productsResponse.data?.success) {
          // Map DB product schema output to frontend UI expects: _id to id, updatedAt to lastUpdated
          const mapped = productsResponse.data.data.products.map((p: any) => ({
            id: p._id,
            name: p.name,
            category: p.category,
            score: p.score,
            status: p.status,
            description: p.description,
            lastUpdated: p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : new Date().toLocaleDateString(),
            aiAnalysis: p.aiAnalysis
          }));
          setRecentProducts(mapped);
        }
      } catch (err: any) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard metrics. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 bg-gray-200 dark:bg-gray-700 rounded-lg w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
          <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
          <div className="h-28 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
        </div>
        <div className="h-96 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-blue-600 dark:text-blue-600">Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400">Welcome to your product transparency dashboard</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-lg border border-red-200 dark:border-red-900/50">
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6 flex items-center">
            <PackageIcon />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Products</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.totalProducts}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center">
            <TrendingUpIcon />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Score</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.averageScore}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 flex items-center">
            <AlertTriangleIcon />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Needs Attention</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.attentionCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Products Table */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Products</h2>
        </CardHeader>
        <CardContent>
          <ProductTable products={recentProducts} />
        </CardContent>
      </Card>
    </div>
  );
}

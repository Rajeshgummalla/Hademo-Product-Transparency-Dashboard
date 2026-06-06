// components/products/ProductView.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Product } from '@/src/types';
import ProductTable from './ProductTable';
import ProductCard from './ProductCard';
import ProductFilters from './ProductFilters';
import { api } from '@/src/services/api';
import { useAuth } from '../layout/AuthProvider';

interface ProductViewProps {
  products?: Product[]; // Kept for interface compatibility
  viewMode?: 'table' | 'grid' | 'list';
}

export default function ProductView({ viewMode = 'table' }: ProductViewProps) {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState<'table' | 'grid' | 'list'>(viewMode);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);

  const canGenerate = user?.role === 'super_admin' || user?.role === 'product_manager';

  const handleBulkGenerate = async () => {
    if (!confirm('Are you sure you want to bulk generate 10 new premium products using AI? This will take a few seconds.')) {
      return;
    }
    setBulkLoading(true);
    setBulkMessage(null);
    try {
      const response = await api.post('/products/bulk-generate', { count: 10 });
      if (response.data?.success) {
        setBulkMessage('Successfully bulk-generated 10 premium products using AI!');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } else {
        setBulkMessage('Failed to generate products.');
      }
    } catch (err: any) {
      setBulkMessage(err.response?.data?.message || 'Error generating products.');
    } finally {
      setBulkLoading(false);
    }
  };
  
  // States for grid/list mode
  const [products, setProducts] = useState<Product[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    scoreRange: [0, 100] as [number, number]
  });

  const [categories, setCategories] = useState<string[]>([]);

  // Fetch unique categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get('/products?limit=100');
        if (response.data?.success) {
          const allCats = response.data.data.products.map((p: any) => p.category);
          setCategories(Array.from(new Set(allCats)).sort() as string[]);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch products for grid/list mode
  const fetchProductsData = async () => {
    if (activeView === 'table') return; // Table handles its own loading
    
    try {
      setLoading(true);
      const params: any = {
        page: currentPage,
        limit: 6, // 6 items per page for card layout
        scoreMin: filters.scoreRange[0],
        scoreMax: filters.scoreRange[1],
        sortField: 'createdAt',
        sortDir: 'desc'
      };

      if (filters.search) params.search = filters.search;
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;

      const response = await api.get('/products', { params });
      
      if (response.data?.success) {
        const mapped = response.data.data.products.map((p: any) => ({
          id: p._id,
          name: p.name,
          category: p.category,
          score: p.score,
          status: p.status,
          description: p.description,
          lastUpdated: p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : new Date().toLocaleDateString(),
          aiAnalysis: p.aiAnalysis
        }));
        setProducts(mapped);
        setTotalProducts(response.data.data.total);
        setTotalPages(response.data.data.pages);
      }
    } catch (err) {
      console.error('Failed to load products for grid/list:', err);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch products when filters/page/view changes (only for grid/list)
  useEffect(() => {
    fetchProductsData();
  }, [activeView, currentPage, filters.search, filters.status, filters.category, filters.scoreRange[0], filters.scoreRange[1]]);

  // Reset to page 1 on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filters.search, filters.status, filters.category, filters.scoreRange[0], filters.scoreRange[1]]);

  const hasActiveFilters = filters.search || filters.status || filters.category || 
                          filters.scoreRange[0] > 0 || filters.scoreRange[1] < 100;

  const clearAllFilters = () => {
    setFilters({
      search: '',
      status: '',
      category: '',
      scoreRange: [0, 100]
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with View Controls */}
      {/* Bulk Generate Status Toast */}
      {bulkMessage && (
        <div className={`px-4 py-3 rounded-lg text-sm font-medium flex items-center gap-2 ${
          bulkMessage.includes('Successfully')
            ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
        }`}>
          {bulkMessage.includes('Successfully') ? '✅' : '❌'} {bulkMessage}
          <button onClick={() => setBulkMessage(null)} className="ml-auto text-lg leading-none opacity-60 hover:opacity-100 cursor-pointer">&times;</button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-blue-600 dark:text-blue-600">Products</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your product catalog and transparency scores
          </p>
        </div>
        
        {/* Actions & View Mode Toggle */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* AI Bulk Generate Button */}
          {canGenerate && (
            <button
              id="bulk-generate-btn"
              onClick={handleBulkGenerate}
              disabled={bulkLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer"
            >
              {bulkLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  Generating…
                </>
              ) : (
                <>
                  <span>🤖</span>
                  AI Generate 10 Products
                </>
              )}
            </button>
          )}

          <div className="text-sm text-gray-500 dark:text-gray-400">
            {activeView === 'table' ? 'Showing tabular catalog' : `${totalProducts} product${totalProducts !== 1 ? 's' : ''}${hasActiveFilters ? ' (filtered)' : ''}`}
          </div>
          <div className="flex border border-gray-300 dark:border-gray-600 rounded-lg p-1 bg-white dark:bg-gray-800">
            {(['table', 'grid', 'list'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setActiveView(mode)}
                className={`px-3 py-1 text-sm font-medium rounded-md transition-all duration-200 cursor-pointer ${
                  activeView === mode
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <span className="hidden sm:inline">
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </span>
                <span className="sm:hidden">
                  {mode === 'table' ? '📊' : mode === 'grid' ? '🟦' : '📃'}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filters (only for Grid & List) */}
      {activeView !== 'table' && (
        <ProductFilters 
          filters={filters} 
          onFiltersChange={setFilters}
          categories={categories}
        />
      )}

      {/* Products Display */}
      {activeView === 'table' ? (
        <ProductTable isCatalogue={true} />
      ) : (
        <div className="relative min-h-[300px]">
          {loading && (
            <div className="absolute inset-0 bg-white/50 dark:bg-gray-900/50 flex items-center justify-center z-10 rounded-lg">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
          )}

          <div className={activeView === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" 
            : "space-y-4"
          }>
            {products.map((product) => (
              <ProductCard 
                key={product.id} 
                product={product} 
                layout={activeView === 'list' ? 'list' : 'grid'}
              />
            ))}
          </div>

          {/* Empty State */}
          {!loading && products.length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="text-gray-400 dark:text-gray-500">
                <svg className="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p className="text-lg font-medium mb-2">No products found</p>
                <p className="text-sm mb-4">
                  {hasActiveFilters 
                    ? "Try adjusting your search or filters" 
                    : "Get started by adding your first product"
                  }
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors cursor-pointer"
                  >
                    Clear all filters
                  </button>
                )}
                {!hasActiveFilters && (
                  <button
                    onClick={() => window.location.href = '/add-product'}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Add Your First Product
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Card View Pagination */}
          {products.length > 0 && totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 px-6 py-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-200 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800 font-medium transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-700 dark:text-gray-200 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-gray-800 font-medium transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
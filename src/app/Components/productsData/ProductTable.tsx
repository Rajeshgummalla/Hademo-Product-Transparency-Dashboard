// components/products/ProductTable.tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Product } from '@/src/types';
import SearchFilter from './SearchFilter';
import ActiveFilters from './ActiveFilters';
import ProductRow from './ProductRow';
import { api } from '@/src/services/api';

interface ProductTableProps {
  products?: Product[];
  isCatalogue?: boolean;
}

export default function ProductTable({ products: initialProducts = [], isCatalogue = false }: ProductTableProps) {
  // Presentational products state (used for catalogue mode)
  const [catalogueProducts, setCatalogueProducts] = useState<Product[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Filter and sort states
  const [sortField, setSortField] = useState<string>('score');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [filters, setFilters] = useState({ status: '', search: '', category: '' });
  const [showFilters, setShowFilters] = useState(false);

  // Dynamic category list
  const [categories, setCategories] = useState<string[]>([]);

  // Fetch categories from backend on mount if in catalogue mode
  useEffect(() => {
    if (isCatalogue) {
      const fetchCategories = async () => {
        try {
          const response = await api.get('/products?limit=100');
          if (response.data?.success) {
            const allCats = response.data.data.products.map((p: any) => p.category);
            setCategories(Array.from(new Set(allCats)).sort() as string[]);
          }
        } catch (err) {
          console.error('Failed to fetch categories:', err);
        }
      };
      fetchCategories();
    }
  }, [isCatalogue]);

  // Fetch catalogue products from server
  const fetchCatalogueData = async () => {
    if (!isCatalogue) return;
    try {
      setLoading(true);
      const params: any = {
        page: currentPage,
        limit: 8,
        sortField,
        sortDir: sortDirection,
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
        setCatalogueProducts(mapped);
        setTotalProducts(response.data.data.total);
        setTotalPages(response.data.data.pages);
      }
    } catch (err) {
      console.error('Error loading catalogue products:', err);
    } finally {
      setLoading(false);
    }
  };

  // Trigger API call when query states change
  useEffect(() => {
    if (isCatalogue) {
      fetchCatalogueData();
    }
  }, [isCatalogue, currentPage, sortField, sortDirection, filters.search, filters.status, filters.category]);

  // Reset page to 1 when filters change
  useEffect(() => {
    if (isCatalogue) {
      setCurrentPage(1);
    }
  }, [filters.search, filters.status, filters.category]);

  // Local-mode filter and sort (for dashboard recent products list)
  const dashboardCategories = useMemo(() => {
    return Array.from(new Set(initialProducts.map(p => p.category))).sort();
  }, [initialProducts]);

  const filteredAndSortedDashboardProducts = useMemo(() => {
    if (isCatalogue) return [];
    return initialProducts
      .filter(p =>
        p.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        (p.description || '').toLowerCase().includes(filters.search.toLowerCase()) ||
        p.category.toLowerCase().includes(filters.search.toLowerCase())
      )
      .filter(p => (filters.status ? p.status === filters.status : true))
      .filter(p => (filters.category ? p.category === filters.category : true))
      .sort((a, b) => {
        const aVal = a[sortField as keyof Product];
        const bVal = b[sortField as keyof Product];

        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }
        return sortDirection === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      });
  }, [initialProducts, isCatalogue, sortField, sortDirection, filters]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const clearFilters = () => setFilters({ status: '', search: '', category: '' });
  const hasActiveFilters = filters.search || filters.status || filters.category;

  const currentProductsList = isCatalogue ? catalogueProducts : filteredAndSortedDashboardProducts;
  const currentCategories = isCatalogue ? categories : dashboardCategories;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
      {/* Filters */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-4">
        <SearchFilter
          search={filters.search}
          setSearch={(value: string) => setFilters(prev => ({ ...prev, search: value }))}
          showFilters={showFilters}
          setShowFilters={setShowFilters}
          hasActiveFilters={!!(filters.search || filters.status || filters.category)}
          clearFilters={clearFilters}
        />

        {(showFilters || hasActiveFilters) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Status</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={filters.status}
                onChange={e => setFilters(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value="">All Status</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="needs_attention">Needs Attention</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Category</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={filters.category}
                onChange={e => setFilters(prev => ({ ...prev, category: e.target.value }))}
              >
                <option value="">All Categories</option>
                {currentCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {hasActiveFilters && <ActiveFilters filters={filters} setFilters={setFilters} />}
      </div>

      {/* Results Count */}
      <div className="px-6 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {isCatalogue ? (
            `Showing ${currentProductsList.length} of ${totalProducts} products`
          ) : (
            `Showing ${filteredAndSortedDashboardProducts.length} of ${initialProducts.length} products`
          )}
          {hasActiveFilters && ' (filtered)'}
        </p>
      </div>

      {/* Table */}
      <div className="overflow-x-auto relative">
        {loading && (
          <div className="absolute inset-0 bg-white/50 dark:bg-gray-800/50 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
          </div>
        )}
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              {['name', 'category', 'score', 'status', 'lastUpdated'].map(field => (
                <th
                  key={field}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${field !== 'status' ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors group' : ''}`}
                  onClick={field !== 'status' ? () => handleSort(field) : undefined}
                >
                  <div className="flex items-center gap-1">
                    {field === 'name' && 'Product'}
                    {field === 'category' && 'Category'}
                    {field === 'score' && 'Score'}
                    {field === 'status' && 'Status'}
                    {field === 'lastUpdated' && 'Last Updated'}
                    {sortField === field && (
                      <span className="text-gray-400 font-bold">{sortDirection === 'asc' ? ' ↑' : ' ↓'}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {currentProductsList.length > 0 ? (
              currentProductsList.map(product => (
                <ProductRow key={product.id} product={product} searchQuery={filters.search} />
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-400 dark:text-gray-500">
                  <p className="text-lg font-medium mb-2">No products found</p>
                  <p className="text-sm mb-4">Try adjusting your search or filters</p>
                  {hasActiveFilters && (
                    <button onClick={clearFilters} className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium transition-colors">
                      Clear all filters
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination for Catalogue Mode */}
      {isCatalogue && totalPages > 1 && (
        <div className="px-6 py-4 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 rounded-b-lg">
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
  );
}

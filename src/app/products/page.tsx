// app/products/page.tsx
'use client';

import ProductView from '../Components/productsData/ProductView';

export default function ProductsPage() {
  return (
    <div className="space-y-6">
      <ProductView viewMode="table" />
    </div>
  );
}

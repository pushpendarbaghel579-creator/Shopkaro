import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useShopNest } from '../context/ShopNestContext';
import { ProductItem } from '../types/shopnest';
import { CATEGORY_IMAGES } from '../data/seedCatalog';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: ProductItem | null;
  onClose: () => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  editingProduct,
  onClose,
}) => {
  const { categories, addProduct, updateProduct } = useShopNest();
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Fashion');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('2499');
  const [discount, setDiscount] = useState('10');
  const [stock, setStock] = useState('25');
  const [sizes, setSizes] = useState('S, M, L, XL');
  const [colors, setColors] = useState('Black, Ivory');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState<ProductItem['status']>('active');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingProduct) {
      setProductName(editingProduct.productName);
      setCategory(editingProduct.category);
      setBrand(editingProduct.brand);
      setPrice(String(editingProduct.price));
      setDiscount(String(editingProduct.discount));
      setStock(String(editingProduct.stock));
      setSizes(editingProduct.sizes.join(', '));
      setColors(editingProduct.colors.join(', '));
      setDescription(editingProduct.description);
      setImageUrl(editingProduct.imageUrl);
      setStatus(editingProduct.status);
    } else {
      setProductName('');
      setCategory(categories[0]?.name || 'Fashion');
      setBrand('');
      setPrice('2499');
      setDiscount('10');
      setStock('25');
      setSizes('S, M, L');
      setColors('Coral Pink, Black');
      setDescription('');
      setImageUrl('');
      setStatus('active');
    }
    setError('');
  }, [editingProduct, open, categories]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Number(price);
    const numDiscount = Number(discount);
    const numStock = Number(stock);

    if (productName.trim().length < 2) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (!brand.trim()) {
      setError('Please enter a brand name.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError('Price must be greater than zero.');
      return;
    }
    if (!Number.isFinite(numDiscount) || numDiscount < 0 || numDiscount > 90) {
      setError('Discount must be between 0% and 90%.');
      return;
    }
    if (!Number.isFinite(numStock) || numStock < 0) {
      setError('Stock cannot be negative.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        productName: productName.trim().slice(0, 140),
        category,
        brand: brand.trim().slice(0, 80),
        price: numPrice,
        discount: numDiscount,
        stock: Math.floor(numStock),
        sizes: sizes.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 12),
        colors: colors.split(',').map((c) => c.trim()).filter(Boolean).slice(0, 12),
        description: description.trim().slice(0, 1200) || `Quality ${category.toLowerCase()} item from ${brand.trim()}.`,
        imageUrl: imageUrl.trim() || CATEGORY_IMAGES[category] || '',
        status: numStock === 0 ? ('out_of_stock' as const) : status,
      };
      if (editingProduct) {
        await updateProduct(editingProduct.productId, payload);
      } else {
        await addProduct(payload);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101129]/60 p-4 backdrop-blur-[2px]">
      <div className="shopnest-scrollbar max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <h2 className="font-display text-lg font-bold text-[#171632]">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            type="button"
            aria-label="Close product form"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#171632]">Product Name *</label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Leather Crossbody Tote"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Brand *</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Aura Studio"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Price (Rs.) *</label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Discount (%)</label>
              <input
                type="number"
                min={0}
                max={90}
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Stock Qty *</label>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono-num text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductItem['status'])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Sizes (comma-separated)</label>
              <input
                type="text"
                value={sizes}
                onChange={(e) => setSizes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#171632]">Colors (comma-separated)</label>
              <input
                type="text"
                value={colors}
                onChange={(e) => setColors(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#171632]">Image URL (optional — auto-assigned by category)</label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/src/assets/images/..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-[#171632]">Description</label>
              <textarea
                rows={3}
                maxLength={1200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe materials, sizing, warranty, and highlights..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/35"
              />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-xs font-bold text-white shadow-md hover:brightness-110 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

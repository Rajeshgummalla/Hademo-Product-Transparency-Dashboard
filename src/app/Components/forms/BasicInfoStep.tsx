// components/forms/BasicInfoStep.tsx
"use client";

import { useState, useEffect } from 'react';
import Card, { CardHeader, CardContent } from '../ui/Card';

interface BasicInfoStepProps {
  data: any;
  onChange: (data: any) => void;
  errors?: any;
}

export default function BasicInfoStep({ data, onChange, errors }: BasicInfoStepProps) {
  // Local state for form data
  const [formData, setFormData] = useState(data.basicInfo || {
    name: '',
    category: '',
    description: ''
  });

  // Local state for errors
  const [localErrors, setLocalErrors] = useState({
    name: '',
    category: '',
    description: ''
  });

  const [loading, setLoading] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState<string | null>(null);
  const [autofillError, setAutofillError] = useState<string | null>(null);

  // Sync state if parent changes data.basicInfo (e.g. from external source or reset)
  useEffect(() => {
    if (data.basicInfo) {
      setFormData(data.basicInfo);
    }
  }, [data.basicInfo]);

  // Update local errors if parent passes errors
  useEffect(() => {
    if (errors?.basicInfo) {
      setLocalErrors(errors.basicInfo);
    }
  }, [errors]);

  // Handle field changes
  const handleChange = (field: string, value: string) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);

    // Clear error for this field if it exists
    if (localErrors[field as keyof typeof localErrors]) {
      setLocalErrors(prev => ({ ...prev, [field]: '' }));
    }

    // Pass updated data to parent
    onChange({ basicInfo: newData });
  };

  const handleAutofill = async () => {
    if (!formData.name?.trim()) return;
    setLoading(true);
    setAutofillError(null);
    setAutofillSuccess(null);
    try {
      const res = await fetch('/api/ai-autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productName: formData.name })
      });
      const json = await res.json();
      if (json.success) {
        const generated = json.data;
        const newBasic = {
          name: formData.name,
          category: generated.basicInfo.category || '',
          description: generated.basicInfo.description || ''
        };
        setFormData(newBasic);
        
        // Pass everything back to parent
        onChange({
          basicInfo: newBasic,
          ingredients: { items: generated.ingredients || [] },
          certifications: { items: generated.certifications || [] },
          goodness: generated.goodness || 50
        });
        
        setAutofillSuccess(`Successfully populated details, ingredients, and certifications for "${formData.name}"!`);
      } else {
        setAutofillError(json.message || 'Failed to auto-populate product details.');
      }
    } catch (err: any) {
      setAutofillError('Could not reach AI service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        {/* Section title */}
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
          Basic Information
        </h2>
        {/* Section description */}
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Provide basic details about your product or use AI Autofill to generate realistic details instantly
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Product Name Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Product Name *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                className={`flex-1 px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${localErrors.name
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                  : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500'
                  }`}
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Enter product name (e.g., Organic Green Tea, Almond Milk)"
              />
              <button
                type="button"
                onClick={handleAutofill}
                disabled={!formData.name?.trim() || loading}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg font-medium text-sm transition-all disabled:opacity-50 flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                {loading ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <span>🤖</span>
                    <span>AI Autofill</span>
                  </>
                )}
              </button>
            </div>
            {/* Show error if exists */}
            {localErrors.name && (
              <p className="mt-1 text-sm text-red-600">{localErrors.name}</p>
            )}

            {autofillSuccess && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400 font-medium">✅ {autofillSuccess}</p>
            )}
            {autofillError && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400 font-medium">⚠️ {autofillError}</p>
            )}
          </div>

          {/* Category Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category *
            </label>
            <select
              required
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${localErrors.category
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500'
                }`}
              value={formData.category}
              onChange={(e) => handleChange('category', e.target.value)}
            >
              <option value="">Select a category</option>
              <option value="Beverages">Beverages</option>
              <option value="Skincare">Skincare</option>
              <option value="Personal Care">Personal Care</option>
              <option value="Food">Food</option>
              <option value="Stationery">Stationery</option>
            </select>
            {/* Show error if exists */}
            {localErrors.category && (
              <p className="mt-1 text-sm text-red-600">{localErrors.category}</p>
            )}
          </div>

          {/* Description Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              rows={4}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white ${localErrors.description
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                : 'border-gray-300 dark:border-gray-600 focus:border-blue-500 focus:ring-blue-500'
                }`}
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Describe your product (at least 20 words)..."
            />
            {/* Show error if exists */}
            {localErrors.description && (
              <p className="mt-1 text-sm text-red-600">{localErrors.description}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


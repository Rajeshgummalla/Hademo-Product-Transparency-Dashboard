// forms/MultiStepForm.tsx
'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BasicInfoStep from './BasicInfoStep';
import IngredientsStep from './IngredientsStep';
import CertificationsStep from './CertificationsStep';
import ReviewStep from './ReviewStep';
import SubmissionResult from './SubmissionResult';
import { FormData, AIResponse, Product } from '@/src/types';
import Button from '../ui/Button';
import { api } from '@/src/services/api';

export default function MultiStepForm() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<FormData>({});
  const [submissionResult, setSubmissionResult] = useState<AIResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const certRef = useRef<{ validate: () => boolean }>(null);

  const steps = [
    { component: BasicInfoStep, title: 'Basic Info' },
    { component: IngredientsStep, title: 'Ingredients' },
    { component: CertificationsStep, title: 'Certifications' },
    { component: ReviewStep, title: 'Review' },
  ];

  const CurrentStepComponent = steps[currentStep].component;

  const updateFormData = (stepData: Partial<FormData>) => {
    setFormData(prev => ({ ...prev, ...stepData }));
  };
const validateStep = (): boolean => {
  setError(null);

  if (currentStep === 0) {
    const basic = formData.basicInfo;
    if (!basic?.name?.trim()) { setError('Product name is required.'); return false; }
    if (!basic?.category?.trim()) { setError('Category is required.'); return false; }
    if (!basic?.description?.trim()) { setError('Description is required.'); return false; }
  }

  if (currentStep === 1) {
    const ingredients = formData.ingredients?.items || [];
    if (ingredients.length === 0) { setError('At least one ingredient is required.'); return false; }

    for (let i = 0; i < ingredients.length; i++) {
      const ing = ingredients[i];
      if (!ing.name?.trim()) { setError(`Ingredient ${i + 1}: Name is required.`); return false; }
      if (ing.percentage === undefined || ing.percentage < 0 || ing.percentage > 100) {
        setError(`Ingredient ${i + 1}: Percentage must be between 0 and 100.`); return false;
      }
      if (!ing.sourcing?.trim()) { setError(`Ingredient ${i + 1}: Sourcing is required.`); return false; }
    }
  }

  if (currentStep === 2) {
    // Use the certRef to validate CertificationsStep
    if (!certRef.current?.validate()) {
      setError('Please fill out all required certification fields correctly.');
      return false;
    }
  }

  return true;
};


  const handleNext = () => {
    if (!validateStep()) return;
    setCurrentStep(prev => prev + 1);
  };

  const handlePrevious = () => {
    setError(null);
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSkipCert = () => {
    setError(null);
    setCurrentStep(prev => prev + 1);
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);
    setError(null);

    const productPayload = {
      name: formData.basicInfo?.name,
      category: formData.basicInfo?.category,
      description: formData.basicInfo?.description,
      ingredients: formData.ingredients?.items || [],
      certifications: formData.certifications?.items || []
    };

    try {
      const response = await api.post('/products', productPayload);
      if (response.data?.success) {
        setSubmissionResult(response.data.data.product.aiAnalysis);
      } else {
        setError('Failed to submit product.');
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.errors?.[0]?.message ||
        'Failed to submit product. Ensure you have Product Manager or Admin permissions.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (submissionResult) {
    return <SubmissionResult result={submissionResult} />;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 flex flex-col">
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentStep === 2 ? (
              <CertificationsStep
                ref={certRef}
                data={formData}
                onChange={updateFormData}
                onSkip={handleSkipCert}
              />
            ) : (
              <CurrentStepComponent data={formData} onChange={updateFormData} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {error && <p className="mt-2 text-red-600">{error}</p>}

      <div className="flex justify-between mt-4 space-x-2">
        <Button onClick={handlePrevious} disabled={currentStep === 0}>Previous</Button>
        {currentStep === 2 && <Button onClick={handleSkipCert}>Skip</Button>}
        <Button onClick={currentStep === steps.length - 1 ? handleSubmit : handleNext}>
        {currentStep === steps.length - 1 ? (loading ? '🤖 AI Analysing & Saving…' : '✅ Submit Product') : 'Next →'}
        </Button>
      </div>
    </div>
  );
}

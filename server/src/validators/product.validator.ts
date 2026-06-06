import { z } from 'zod';

const certificationIdRegex = /^(?=.*[0-9])(?=.*[a-zA-Z])[a-zA-Z0-9\s\-]+$/; // Accepts alphanumeric, spaces, and hyphens

const ingredientSchema = z.object({
  name: z.string().trim().min(1, 'Ingredient name is required'),
  percentage: z.number().min(0, 'Percentage must be >= 0').max(100, 'Percentage must be <= 100'),
  sourcing: z.string().trim().min(1, 'Sourcing details are required')
});

const certificationSchema = z.object({
  type: z.enum(['organic', 'fair_trade', 'cruelty_free', 'vegan', 'non_gmo', 'sustainable', 'other']),
  id: z.string().trim().min(1, 'Certification ID is required').refine(
    (val: string) => certificationIdRegex.test(val),
    { message: 'ID must contain both letters and numbers, and only alphanumeric/spaces/hyphens' }
  ),
  issuer: z.string().trim().min(1, 'Issuer is required')
});

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required'),
  category: z.string().trim().min(1, 'Category is required'),
  description: z.string().trim().min(1, 'Description is required'),
  ingredients: z.array(ingredientSchema).min(1, 'At least one ingredient is required'),
  certifications: z.array(certificationSchema).optional(),
  status: z.enum(['published', 'draft', 'needs_attention']).optional()
});

export const updateProductSchema = createProductSchema.partial();

import { Schema, model, Document, Types } from 'mongoose';

export interface IIngredient {
  name: string;
  percentage: number;
  sourcing: string;
}

export interface ICertification {
  type: string;
  id: string; // The certificate ID
  issuer: string;
}

export interface IAIResponse {
  productName: string;
  score: number;
  explanation: string;
  suggestions: string[];
  flags: string[];
  certifications?: ICertification[];
  goodness?: number;
  overallVerdict?: string;
  ingredientBreakdown?: Array<{ name: string; rating: 'safe' | 'caution' | 'avoid'; reason: string }>;
}

export interface IProduct extends Document {
  name: string;
  category: string;
  description: string;
  ingredients: IIngredient[];
  certifications: ICertification[];
  score: number;
  status: 'published' | 'draft' | 'needs_attention';
  aiAnalysis: IAIResponse;
  owner: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>({
  name: { type: String, required: true, trim: true, index: true },
  category: { type: String, required: true, trim: true, index: true },
  description: { type: String, required: true },
  ingredients: [{
    name: { type: String, required: true },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    sourcing: { type: String, required: true }
  }],
  certifications: [{
    type: { type: String, required: true },
    id: { type: String, required: true },
    issuer: { type: String, required: true }
  }],
  score: { type: Number, required: true, min: 0, max: 100, index: true },
  status: { 
    type: String, 
    enum: ['published', 'draft', 'needs_attention'], 
    default: 'draft', 
    index: true 
  },
  aiAnalysis: {
    productName: { type: String, required: true },
    score: { type: Number, required: true },
    explanation: { type: String, required: true },
    suggestions: [{ type: String }],
    flags: [{ type: String }],
    goodness: { type: Number },
    overallVerdict: { type: String },
    ingredientBreakdown: [{
      name: { type: String },
      rating: { type: String, enum: ['safe', 'caution', 'avoid'] },
      reason: { type: String }
    }]
  },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

// Create text index for search functionality
ProductSchema.index({ name: 'text', description: 'text', category: 'text' });

export const Product = model<IProduct>('Product', ProductSchema);

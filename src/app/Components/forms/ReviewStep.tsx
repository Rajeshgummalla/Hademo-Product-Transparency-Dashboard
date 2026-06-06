// components/forms/ReviewStep.tsx
'use client';

import { useEffect, useState } from 'react';
import Card, { CardHeader, CardContent } from '../ui/Card';
import { FormData } from '@/src/types';

interface IngredientRating {
  name: string;
  rating: 'safe' | 'caution' | 'avoid';
  reason: string;
}

interface AIPreviewResult {
  score: number;
  goodness: number;
  explanation: string;
  suggestions: string[];
  flags: string[];
  ingredientBreakdown: IngredientRating[];
  overallVerdict: string;
}

const ratingColor = {
  safe: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  caution: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  avoid: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

const ratingIcon = { safe: '✅', caution: '⚠️', avoid: '❌' };

const verdictColor: Record<string, string> = {
  Excellent: 'text-green-600 dark:text-green-400',
  Good: 'text-blue-600 dark:text-blue-400',
  Fair: 'text-yellow-600 dark:text-yellow-400',
  Poor: 'text-red-600 dark:text-red-400',
};

function ScoreRing({ value, label, color }: { value: number; label: string; color: string }) {
  const r = 38;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={r} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <circle
          cx="48" cy="48" r={r} fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 48 48)"
          style={{ transition: 'stroke-dasharray 1s ease' }}
        />
        <text x="48" y="52" textAnchor="middle" fontSize="18" fontWeight="bold" fill="currentColor" className="fill-gray-900 dark:fill-white">
          {value}
        </text>
      </svg>
      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</span>
    </div>
  );
}

export default function ReviewStep({ data }: { data: FormData }) {
  const [aiResult, setAiResult] = useState<AIPreviewResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAIPreview = async () => {
      setAiLoading(true);
      setAiError(null);
      try {
        const payload = {
          name: data.basicInfo?.name,
          category: data.basicInfo?.category,
          description: data.basicInfo?.description,
          ingredients: data.ingredients?.items || [],
          certifications: data.certifications?.items || [],
        };

        const res = await fetch('/api/ai-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json.success) {
          setAiResult(json.data);
        } else {
          setAiError(json.message || 'AI analysis failed.');
        }
      } catch {
        setAiError('Could not reach AI service. Check your connection.');
      } finally {
        setAiLoading(false);
      }
    };

    fetchAIPreview();
  }, []);

  return (
    <div className="space-y-6">
      {/* ── Product Summary ── */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Review &amp; Submit</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Check your product info below, then submit</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-xl">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Product Name</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">{data.basicInfo?.name || '—'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Category</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">{data.basicInfo?.category || '—'}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Description</p>
              <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">{data.basicInfo?.description || '—'}</p>
            </div>
          </div>

          {/* Ingredients */}
          {data.ingredients?.items && data.ingredients.items.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                Ingredients ({data.ingredients.items.length})
              </p>
              <div className="space-y-2">
                {data.ingredients.items.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-700 rounded-lg text-sm">
                    <span className="font-medium text-gray-900 dark:text-white">{ing.name}</span>
                    <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
                      <span>{ing.percentage}%</span>
                      <span className="text-xs">· {ing.sourcing}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Certifications */}
          {data.certifications?.items && data.certifications.items.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Certifications</p>
              <div className="flex flex-wrap gap-2">
                {data.certifications.items.map((cert, i) => (
                  <span key={i} className="px-2.5 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-xs rounded-full font-medium">
                    {cert.type} · {cert.issuer}
                  </span>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── AI Live Analysis ── */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">AI Transparency Analysis</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Powered by GPT-4o — analysing your product in real time</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {aiLoading && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-blue-100 dark:border-blue-900" />
                <div className="absolute inset-0 rounded-full border-4 border-t-blue-600 animate-spin" />
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 animate-pulse">
                GPT-4o is analysing your product…
              </p>
            </div>
          )}

          {aiError && !aiLoading && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl text-sm border border-red-200 dark:border-red-900/50">
              ⚠️ {aiError}
            </div>
          )}

          {aiResult && !aiLoading && (
            <div className="space-y-6">
              {/* Score Rings */}
              <div className="flex flex-wrap justify-center gap-8 p-6 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-950/20 rounded-xl">
                <ScoreRing value={aiResult.score} label="Transparency Score" color="#3b82f6" />
                <ScoreRing value={aiResult.goodness} label="Goodness %" color="#10b981" />
                <div className="flex flex-col items-center justify-center gap-1">
                  <span className={`text-4xl font-extrabold ${verdictColor[aiResult.overallVerdict] || 'text-gray-700'}`}>
                    {aiResult.overallVerdict}
                  </span>
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Overall Verdict</span>
                </div>
              </div>

              {/* Explanation */}
              <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-xl border border-blue-100 dark:border-blue-900/50">
                <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed">{aiResult.explanation}</p>
              </div>

              {/* Ingredient Breakdown */}
              {aiResult.ingredientBreakdown && aiResult.ingredientBreakdown.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                    🧪 Ingredient Safety Breakdown
                  </h4>
                  <div className="space-y-2">
                    {aiResult.ingredientBreakdown.map((item, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                        <span className={`mt-0.5 px-2 py-0.5 rounded-full text-xs font-bold ${ratingColor[item.rating]}`}>
                          {ratingIcon[item.rating]} {item.rating.charAt(0).toUpperCase() + item.rating.slice(1)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Flags */}
              {aiResult.flags && aiResult.flags.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">🚩 Compliance Flags</h4>
                  <ul className="space-y-1.5">
                    {aiResult.flags.map((flag, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
                        <span className="mt-0.5 shrink-0">•</span>{flag}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggestions */}
              {aiResult.suggestions && aiResult.suggestions.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">💡 AI Suggestions</h4>
                  <ul className="space-y-2">
                    {aiResult.suggestions.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 p-2.5 bg-green-50 dark:bg-green-950/20 rounded-lg text-sm text-green-700 dark:text-green-300">
                        <span className="shrink-0 mt-0.5">→</span>{s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
// components/forms/SubmissionResult.tsx
'use client';

import { AIResponse } from '@/src/types';
import Card, { CardHeader, CardContent } from '../ui/Card';
import { CheckCircle } from 'lucide-react';
import Link from 'next/link';

const scoreColor = (score: number) => {
  if (score >= 80) return '#10b981'; // green
  if (score >= 60) return '#3b82f6'; // blue
  if (score >= 40) return '#f59e0b'; // amber
  return '#ef4444';                  // red
};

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
    <div className="flex flex-col items-center gap-1.5">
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
        <text x="48" y="54" textAnchor="middle" fontSize="18" fontWeight="bold" fill="currentColor" className="fill-gray-900 dark:fill-white">
          {value}
        </text>
      </svg>
      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</span>
    </div>
  );
}

export default function SubmissionResult({ result }: { result: AIResponse }) {
  const color = scoreColor(result.score);
  const goodnessVal = result.goodness ?? 50;
  const goodnessColor = scoreColor(goodnessVal);
  const finalVerdict = result.overallVerdict || (result.score >= 80 ? 'Excellent' : result.score >= 60 ? 'Good' : result.score >= 40 ? 'Fair' : 'Poor');

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-10">
      {/* ── Hero ── */}
      <div className="text-center py-6">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 dark:bg-green-900/40 rounded-full mb-4">
          <CheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Product Submitted!</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">
          GPT-4o has completed the transparency analysis and saved the product.
        </p>
      </div>

      {/* ── Scores ── */}
      <Card>
        <CardHeader>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">📊 Transparency &amp; Goodness Scores</h3>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap justify-center items-center gap-10 py-4 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-800 dark:to-blue-950/20 rounded-xl mb-4">
            <ScoreRing value={result.score} label="Transparency Score" color={color} />
            <ScoreRing value={goodnessVal} label="Goodness %" color={goodnessColor} />
            <div className="flex flex-col items-center justify-center gap-1">
              <span className={`text-4xl font-extrabold ${verdictColor[finalVerdict] || 'text-gray-700'}`}>
                {finalVerdict}
              </span>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Overall Verdict</span>
            </div>
          </div>

          {/* Verdict Banner */}
          <div className={`p-4 rounded-xl text-center border-2 ${
            result.score >= 80 ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' :
            result.score >= 60 ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800' :
            result.score >= 40 ? 'bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800' :
            'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800'
          }`}>
            <p className="text-base font-semibold text-gray-800 dark:text-gray-200">{result.explanation}</p>
          </div>
        </CardContent>
      </Card>

      {/* ── Ingredient Safety Breakdown ── */}
      {result.ingredientBreakdown && result.ingredientBreakdown.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">🧪 Ingredient Safety Breakdown</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Safety assessment for formulation ingredients</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {result.ingredientBreakdown.map((item, i) => (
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
          </CardContent>
        </Card>
      )}

      {/* ── Flags ── */}
      {result.flags && result.flags.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">🚩 Compliance Flags</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Issues identified by GPT-4o</p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.flags.map((flag, i) => (
                <li key={i} className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
                  <span className="text-red-500 mt-0.5 shrink-0">⚠️</span>
                  <span className="text-sm text-red-700 dark:text-red-300">{flag}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* ── Suggestions ── */}
      {result.suggestions && result.suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">💡 AI Suggestions</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Actionable steps to boost your score</p>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.suggestions.map((s, i) => (
                <li key={i} className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                  <span className="text-green-600 dark:text-green-400 font-bold shrink-0">→</span>
                  <span className="text-sm text-green-800 dark:text-green-200">{s}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* ── Certifications ── */}
      {result.certifications && result.certifications.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">🏅 Certifications</h3>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {result.certifications.map((cert, i) => (
                <div key={i} className="px-3 py-1.5 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-full text-sm text-blue-700 dark:text-blue-300 font-medium">
                  {cert.type} · {cert.issuer}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Actions ── */}
      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
        <Link
          href="/products"
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-colors text-center"
        >
          View All Products →
        </Link>
        <Link
          href="/add-product"
          className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 text-sm font-semibold rounded-xl transition-colors text-center"
        >
          + Add Another Product
        </Link>
      </div>
    </div>
  );
}

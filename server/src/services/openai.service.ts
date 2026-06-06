import OpenAI from 'openai';
import { IIngredient, ICertification, IAIResponse } from '../models/Product';

// Lazy-initialise client so the module doesn't crash if the key is missing
let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set in the environment');
    }
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return client;
}

export interface OpenAIAnalysisResult {
  score: number;
  explanation: string;
  suggestions: string[];
  flags: string[];
  goodness: number;
  overallVerdict: string;
  ingredientBreakdown: Array<{ name: string; rating: 'safe' | 'caution' | 'avoid'; reason: string }>;
}

/**
 * Calls GPT-4o to deeply analyse product transparency data and return a
 * structured score with actionable suggestions and compliance flags.
 */
export class OpenAIService {
  public static async analyseTransparency(
    productName: string,
    ingredients: IIngredient[],
    certifications: ICertification[]
  ): Promise<OpenAIAnalysisResult> {
    const model = process.env.OPENAI_MODEL ?? 'gpt-4o';

    const ingredientSummary =
      ingredients.length === 0
        ? 'No ingredients provided.'
        : ingredients
            .map(
              (ing) =>
                `- ${ing.name} (${ing.percentage}%, sourced from: ${ing.sourcing || 'unspecified'})`
            )
            .join('\n');

    const certSummary =
      certifications.length === 0
        ? 'No certifications provided.'
        : certifications
            .map((c) => `- ${c.type} (ID: ${c.id}, Issuer: ${c.issuer})`)
            .join('\n');

    const systemPrompt = `You are an expert product transparency auditor specialising in food, cosmetics, and consumer goods.
Your role is to evaluate product data and return a structured JSON transparency report.

Scoring guide (0-100):
- Start at 100
- Deduct points for: missing ingredients (-30), incomplete sourcing (-10 each), percentage total < 95% (-15),
  unverified organic claim (-20), no certifications (-10), suspicious or vague ingredient names (-5 each),
  certifications with no ID/issuer (-5 each).
- Award bonus points for: highly detailed sourcing, recognised eco-labels (Ecocert, USDA Organic, Fairtrade, etc.).

Also evaluate:
- "goodness": Overall product quality percentage (0-100) based on how natural, safe, and ethical the product is.
- "ingredientBreakdown": For each ingredient, rate it as "safe", "caution", or "avoid" with a short reason.
- "overallVerdict": One word rating: Excellent|Good|Fair|Poor

Return ONLY a valid JSON object with this exact shape — no markdown, no prose, just JSON:
{
  "score": <integer 0-100>,
  "goodness": <integer 0-100>,
  "explanation": "<one-paragraph summary of the product's transparency level>",
  "suggestions": ["<actionable suggestion 1>", "..."],
  "flags": ["<compliance flag 1>", "..."],
  "ingredientBreakdown": [
    { "name": "<ingredient name>", "rating": "safe|caution|avoid", "reason": "<short reason>" }
  ],
  "overallVerdict": "<Excellent|Good|Fair|Poor>"
}`;

    const userPrompt = `Product name: ${productName}

Ingredients:
${ingredientSummary}

Certifications:
${certSummary}

Please analyse this product and return the transparency JSON report.`;

    try {
      const completion = await getClient().chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.2,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      });

      const raw = completion.choices[0]?.message?.content ?? '{}';
      const parsed = JSON.parse(raw) as OpenAIAnalysisResult;

      // Defensive: ensure score is bounded
      parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score ?? 50)));
      parsed.goodness = Math.max(0, Math.min(100, Math.round(parsed.goodness ?? 50)));
      parsed.suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
      parsed.flags = Array.isArray(parsed.flags) ? parsed.flags : [];
      parsed.explanation = parsed.explanation ?? 'No explanation provided.';
      parsed.overallVerdict = parsed.overallVerdict || 'Fair';
      parsed.ingredientBreakdown = Array.isArray(parsed.ingredientBreakdown) ? parsed.ingredientBreakdown : [];

      return parsed;
    } catch (err: any) {
      console.error('[OpenAIService] Error calling OpenAI API:', err?.message ?? err);
      throw err;
    }
  }

  /**
   * Generate a plain-English explanation for a single product's stored AI analysis.
   * Used by the /api/products/:id/explain endpoint.
   */
  public static async explainAnalysis(
    productName: string,
    aiAnalysis: IAIResponse
  ): Promise<string> {
    const model = process.env.OPENAI_MODEL ?? 'gpt-4o';

    const prompt = `You are a friendly product transparency advisor. Given the following transparency audit
result for the product "${productName}", write a 2-3 sentence plain-English explanation suitable for a
consumer-facing dashboard. Be concise, honest, and constructive.

Audit data:
- Score: ${aiAnalysis.score}/100
- Flags: ${(aiAnalysis.flags ?? []).join(', ') || 'None'}
- Suggestions: ${(aiAnalysis.suggestions ?? []).join('; ') || 'None'}`;

    const completion = await getClient().chat.completions.create({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      max_tokens: 200
    });

    return completion.choices[0]?.message?.content?.trim() ?? aiAnalysis.explanation;
  }

  public static async generateBulkProducts(count: number): Promise<any[]> {
    const model = process.env.OPENAI_MODEL ?? 'gpt-4o';
    const systemPrompt = `You are an expert product database generator.
Generate a list of exactly ${count} diverse, premium, and realistic consumer products that do not overlap with each other.
Cover these categories: "Beverages", "Skincare", "Personal Care", "Food", "Stationery".
For each product:
- "name": Premium product name (e.g. "Pure Hibiscus Herbal Infusion", "Hydrating Hyaluronic Acid Serum", etc.)
- "category": One of the 5 categories
- "description": Detailed description of 2-3 sentences
- "ingredients": A realistic list of 3-6 ingredients, each having "name", "percentage" (which MUST sum to exactly 100), and "sourcing" (country/origin description)
- "certifications": A list of 1-3 certifications typical for the product (e.g., type is organic, vegan, cruelty_free, fair_trade, non_gmo, sustainable, or other) with realistic alphanumeric ID (e.g. "USDA-481A" or "VGN-102B") and issuer name.

Return ONLY this exact JSON structure:
{
  "products": [
    {
      "name": "...",
      "category": "Food|Beverages|Skincare|Personal Care|Stationery",
      "description": "...",
      "ingredients": [
        { "name": "...", "percentage": <number>, "sourcing": "..." }
      ],
      "certifications": [
        { "type": "organic|fair_trade|cruelty_free|vegan|non_gmo|sustainable|other", "id": "...", "issuer": "..." }
      ]
    }
  ]
}`;

    try {
      const completion = await getClient().chat.completions.create({
        model,
        messages: [{ role: 'system', content: systemPrompt }],
        temperature: 0.8,
        max_tokens: 4000,
        response_format: { type: 'json_object' }
      });

      const raw = completion.choices[0]?.message?.content ?? '{}';
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed.products) ? parsed.products : [];
    } catch (err: any) {
      console.error('[OpenAIService] Bulk generation failed:', err?.message ?? err);
      return [];
    }
  }
}

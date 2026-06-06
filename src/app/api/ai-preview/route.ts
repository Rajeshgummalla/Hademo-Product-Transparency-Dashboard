import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, category, description, ingredients, certifications } = body;

    if (!name) {
      return NextResponse.json({ success: false, message: 'Product name is required' }, { status: 400 });
    }

    const ingredientSummary =
      !ingredients || ingredients.length === 0
        ? 'No ingredients provided.'
        : ingredients
            .map((ing: any) => `- ${ing.name} (${ing.percentage}%, sourced from: ${ing.sourcing || 'unspecified'})`)
            .join('\n');

    const certSummary =
      !certifications || certifications.length === 0
        ? 'No certifications provided.'
        : certifications
            .map((c: any) => `- ${c.type} (ID: ${c.id}, Issuer: ${c.issuer})`)
            .join('\n');

    const systemPrompt = `You are an expert product transparency auditor specialising in food, cosmetics, and consumer goods.
Analyse the product data and return a structured JSON transparency report.

Scoring (0–100): Start at 100 and deduct for issues found:
- Missing ingredients: -30
- Ingredient % total < 95%: -15
- Missing sourcing info per ingredient: -10 each
- Unverified organic claim: -20
- No certifications: -10
- Suspicious/vague ingredient names: -5 each

Also evaluate:
- "goodness": Overall product quality percentage (0-100) based on how natural, safe, and ethical the product is
- "ingredientBreakdown": For each ingredient, rate it as "safe", "caution", or "avoid" with a short reason

Return ONLY this exact JSON structure (no markdown, no extra text):
{
  "score": <integer 0-100>,
  "goodness": <integer 0-100>,
  "explanation": "<2-3 sentence summary>",
  "suggestions": ["<actionable suggestion>"],
  "flags": ["<compliance flag>"],
  "ingredientBreakdown": [
    { "name": "<ingredient name>", "rating": "safe|caution|avoid", "reason": "<short reason>" }
  ],
  "overallVerdict": "<one word: Excellent|Good|Fair|Poor>"
}`;

    const userPrompt = `Product Name: ${name}
Category: ${category || 'Not specified'}
Description: ${description || 'Not provided'}

Ingredients:
${ingredientSummary}

Certifications:
${certSummary}

Analyse this product and return the transparency JSON report.`;

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2,
      max_tokens: 1000,
      response_format: { type: 'json_object' }
    });

    const raw = completion.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(raw);

    // Sanitise response
    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score ?? 50)));
    parsed.goodness = Math.max(0, Math.min(100, Math.round(parsed.goodness ?? 50)));
    parsed.suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions : [];
    parsed.flags = Array.isArray(parsed.flags) ? parsed.flags : [];
    parsed.ingredientBreakdown = Array.isArray(parsed.ingredientBreakdown) ? parsed.ingredientBreakdown : [];
    parsed.overallVerdict = parsed.overallVerdict || 'Fair';

    return NextResponse.json({ success: true, data: parsed });
  } catch (err: any) {
    console.error('[AI Preview API] Error:', err?.message ?? err);
    return NextResponse.json(
      { success: false, message: 'AI analysis failed. Please try again.' },
      { status: 500 }
    );
  }
}

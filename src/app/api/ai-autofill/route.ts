import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productName } = body;

    if (!productName || productName.trim() === '') {
      return NextResponse.json(
        { success: false, message: 'Product name is required for generation' },
        { status: 400 }
      );
    }

    const systemPrompt = `You are an expert product formulator and sustainability auditor.
Given a product name, you must generate a highly realistic set of details for the product database.
Map the product to one of these exact categories: "Beverages", "Skincare", "Personal Care", "Food", "Stationery".
Create a realistic product description of at least 20-30 words.
Generate a realistic ingredients list where the sum of percentages is EXACTLY 100.
Generate 1 to 3 realistic certifications that this product would typically have (e.g. organic, vegan, cruelty free, non-gmo, fair trade).
Each certification ID MUST be alphanumeric (containing both letters and numbers, e.g. "USDA-481A" or "VGN-102B").
Estimate a "goodness" percentage (0-100) representing how natural, healthy, and ethically made the product is.

Return ONLY this exact JSON structure (no markdown, no extra text, must be parseable JSON):
{
  "basicInfo": {
    "name": "<product name>",
    "category": "Beverages|Skincare|Personal Care|Food|Stationery",
    "description": "<detailed description>"
  },
  "ingredients": [
    { "name": "<ingredient name>", "percentage": <number>, "sourcing": "<origin/source>" }
  ],
  "certifications": [
    { "type": "organic|fair_trade|cruelty_free|vegan|non_gmo|sustainable|other", "id": "<alphanumeric ID>", "issuer": "<issuer name>" }
  ],
  "goodness": <integer 0-100>
}`;

    const userPrompt = `Generate details for the product: "${productName}"`;

    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.6,
      max_tokens: 1200,
      response_format: { type: 'json_object' }
    });

    const raw = completion.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(raw);

    // Validate and clean up
    if (parsed.ingredients && Array.isArray(parsed.ingredients)) {
      // Ensure sum is exactly 100
      let totalPercentage = parsed.ingredients.reduce((acc: number, item: any) => acc + (Number(item.percentage) || 0), 0);
      if (totalPercentage > 0 && totalPercentage !== 100) {
        // Normalise percentages to sum up to 100
        parsed.ingredients = parsed.ingredients.map((item: any) => ({
          ...item,
          percentage: parseFloat(((item.percentage / totalPercentage) * 100).toFixed(1))
        }));
        // Adjust the last one to make it exactly 100
        const currentSum = parsed.ingredients.reduce((acc: number, item: any) => acc + item.percentage, 0);
        if (currentSum !== 100 && parsed.ingredients.length > 0) {
          const diff = 100 - currentSum;
          parsed.ingredients[parsed.ingredients.length - 1].percentage = parseFloat((parsed.ingredients[parsed.ingredients.length - 1].percentage + diff).toFixed(1));
        }
      }
    }

    return NextResponse.json({ success: true, data: parsed });
  } catch (err: any) {
    console.error('[AI Autofill API] Error:', err?.message ?? err);
    return NextResponse.json(
      { success: false, message: 'AI autofill failed. Please try again.' },
      { status: 500 }
    );
  }
}

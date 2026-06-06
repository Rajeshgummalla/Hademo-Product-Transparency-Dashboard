import { IIngredient, ICertification, IAIResponse } from '../models/Product';
import { OpenAIService } from './openai.service';

export class AnalyticsService {
  /**
   * Primary path: calls GPT-4o via OpenAIService to compute a rich transparency score.
   * Falls back to the rule-based engine if OpenAI is unavailable or the key is missing.
   */
  public static async calculateTransparencyScore(
    name: string,
    ingredients: IIngredient[],
    certifications: ICertification[]
  ): Promise<IAIResponse> {
    try {
      const result = await OpenAIService.analyseTransparency(name, ingredients, certifications);

      return {
        productName: name,
        score: result.score,
        explanation: result.explanation,
        suggestions: result.suggestions,
        flags: result.flags,
        certifications,
        goodness: result.goodness,
        overallVerdict: result.overallVerdict,
        ingredientBreakdown: result.ingredientBreakdown
      };
    } catch (err: any) {
      console.warn(
        '[AnalyticsService] OpenAI call failed, falling back to rule-based engine:',
        err?.message ?? err
      );
      return AnalyticsService.ruleBasedScore(name, ingredients, certifications);
    }
  }

  /**
   * Legacy rule-based scoring — used as a fallback when OpenAI is unavailable.
   */
  public static ruleBasedScore(
    name: string,
    ingredients: IIngredient[],
    certifications: ICertification[]
  ): IAIResponse {
    let score = 100;
    const suggestions: string[] = [];
    const flags: string[] = [];

    // 1. Check ingredients
    if (!ingredients || ingredients.length === 0) {
      score -= 30;
      flags.push('Missing ingredient data');
      suggestions.push('Specify all ingredients to achieve baseline visibility');
    } else {
      const sumPercentage = ingredients.reduce((sum, ing) => sum + (ing.percentage || 0), 0);
      if (sumPercentage < 95) {
        score -= 15;
        flags.push('Incomplete formulation percentage declaration');
        suggestions.push('Disclose ingredient values to sum up to at least 95-100%');
      }

      const emptySourcing = ingredients.filter((ing) => !ing.sourcing || ing.sourcing.trim() === '');
      if (emptySourcing.length > 0) {
        score -= 10 * emptySourcing.length;
        flags.push('Incomplete sourcing details for ingredients');
        suggestions.push(
          'Specify clear country of origin/sourcing locations for raw ingredients'
        );
      }
    }

    // 2. Organic claim check
    const isOrganicClaimed = name.toLowerCase().includes('organic');
    const hasOrganicCert =
      certifications && certifications.some((cert) => cert.type === 'organic');

    if (isOrganicClaimed && !hasOrganicCert) {
      score -= 20;
      flags.push('Unverified organic claim');
      suggestions.push(
        'Provide a valid organic certification credential to support the claims'
      );
    }

    // 3. General certification check
    if (!certifications || certifications.length === 0) {
      score -= 10;
      flags.push('No verified certifications');
      suggestions.push('Add verified third-party eco-labels to increase scoring metrics');
    }

    score = Math.max(0, Math.min(100, score));

    let explanation = `Excellent transparency score of ${score}/100. Robust data provided.`;
    if (score < 80) {
      explanation = `Good transparency index of ${score}/100. Addressing open compliance suggestions can boost your standing.`;
    }
    if (score < 60) {
      explanation = `Attention Required. Transparency index is at ${score}/100. Multiple validation flags require clarification.`;
    }

    const goodness = Math.max(0, Math.min(100, score - 5));
    
    let overallVerdict = 'Fair';
    if (score >= 80) overallVerdict = 'Excellent';
    else if (score >= 60) overallVerdict = 'Good';
    else if (score >= 40) overallVerdict = 'Fair';
    else overallVerdict = 'Poor';

    const ingredientBreakdown = (ingredients || []).map(ing => ({
      name: ing.name,
      rating: 'safe' as const,
      reason: 'Standard ingredient with no known adverse issues in default usage.'
    }));

    return {
      productName: name,
      score,
      explanation,
      suggestions,
      flags,
      certifications,
      goodness,
      overallVerdict,
      ingredientBreakdown
    };
  }
}

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnalyticsService = void 0;
class AnalyticsService {
    /**
     * Performs an audit on the product formula & certification details to derive a transparency index
     */
    static calculateTransparencyScore(name, ingredients, certifications) {
        let score = 100;
        const suggestions = [];
        const flags = [];
        // 1. Check ingredients
        if (!ingredients || ingredients.length === 0) {
            score -= 30;
            flags.push('Missing ingredient data');
            suggestions.push('Specify all ingredients to achieve baseline visibility');
        }
        else {
            const sumPercentage = ingredients.reduce((sum, ing) => sum + (ing.percentage || 0), 0);
            if (sumPercentage < 95) {
                score -= 15;
                flags.push('Incomplete formulation percentage declaration');
                suggestions.push('Disclose ingredient values to sum up to at least 95-100%');
            }
            const emptySourcing = ingredients.filter(ing => !ing.sourcing || ing.sourcing.trim() === '');
            if (emptySourcing.length > 0) {
                score -= 10 * emptySourcing.length;
                flags.push('Incomplete sourcing details for ingredients');
                suggestions.push('Specify clear country of origin/sourcing locations for raw ingredients');
            }
        }
        // 2. Organic check
        const isOrganicClaimed = name.toLowerCase().includes('organic');
        const hasOrganicCert = certifications && certifications.some(cert => cert.type === 'organic');
        if (isOrganicClaimed && !hasOrganicCert) {
            score -= 20;
            flags.push('Unverified organic claim');
            suggestions.push('Provide a valid organic certification credential to support the claims');
        }
        // 3. General certification checks
        if (!certifications || certifications.length === 0) {
            score -= 10;
            flags.push('No verified certifications');
            suggestions.push('Add verified third-party eco-labels to increase scoring metrics');
        }
        // Ensure score is bounded between 0 and 100
        score = Math.max(0, Math.min(100, score));
        // Construct AI analysis report
        let explanation = `Excellent transparency score of ${score}/100. Robust data provided.`;
        if (score < 80) {
            explanation = `Good transparency index of ${score}/100. Addressing open compliance suggestions can boost your standing.`;
        }
        if (score < 60) {
            explanation = `Attention Required. Transparency index is at ${score}/100. Multiple validation flags require clarification.`;
        }
        return {
            productName: name,
            score,
            explanation,
            suggestions,
            flags,
            certifications
        };
    }
}
exports.AnalyticsService = AnalyticsService;
//# sourceMappingURL=analytics.service.js.map
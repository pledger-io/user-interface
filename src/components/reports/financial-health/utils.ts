import { HealthComponent, HealthRating } from "../../../types/types";

export const metrics = {
    SAVINGS_RATE: { key: 'savings-rate', worst: 0, best: 0.2 },
    DEBT_TO_INCOME: { key: 'debt-to-income', worst: 0.5, best: 0.15 },
    BUDGET_ADHERENCE: { key: 'budget-adherence', worst: 1.5, best: 1 }
}

export const tipKey = (component: HealthComponent) => {
    if (!component.available || component.score == null) {
        return component.unavailableReason === 'NO_BUDGET'
            ? 'page.reports.health.no-budget' : 'page.dashboard.health.empty'
    }
    const band = component.score >= 80 ? 'high' : component.score >= 40 ? 'medium' : 'low'
    return `page.reports.health.tip.${metrics[component.type].key}.${band}`
}

export const healthRatings = {
    AT_RISK: { color: '--warning-color', icon: 'mdi:alert-octagon-outline', label: 'common.health.rating.at-risk' },
    FAIR: { color: '--info-color', icon: 'mdi:information-outline', label: 'common.health.rating.fair' },
    GOOD: { color: '--success-color', icon: 'mdi:check-circle-outline', label: 'common.health.rating.good' },
    EXCELLENT: { color: '--success-color', icon: 'mdi:star-circle-outline', label: 'common.health.rating.excellent' }
} satisfies Record<HealthRating, { color: string, icon: string, label: string }>

import { describe, expect, it } from "vitest";
import { HealthComponent } from "../../../types/types";
import { healthRatings, tipKey } from "./utils";

const savings: HealthComponent = {
    type: 'SAVINGS_RATE', available: true, score: 0, value: 0, weight: 0.35, details: {}
}

describe('health ratings', () => {
    it.each(Object.values(healthRatings))('provides an accessible theme mapping for $label', rating => {
        expect(rating.color).toMatch(/^--(warning|info|success)-color$/)
        expect(rating.icon).toMatch(/^mdi:/)
        expect(rating.label).toMatch(/^common\.health\.rating\./)
    })
})

describe('tipKey', () => {
    it.each([[0, 'low'], [39, 'low'], [40, 'medium'], [79, 'medium'], [80, 'high']] as const)(
        'selects a tip for %i points', (score, band) => {
            expect(tipKey({ ...savings, score })).toBe('page.reports.health.tip.savings-rate.' + band)
        })
    it('uses the missing data reason instead of a score', () => {
        expect(tipKey({ ...savings, available: false, unavailableReason: 'NO_INCOME' })).toBe('page.dashboard.health.empty')
        expect(tipKey({ ...savings, type: 'BUDGET_ADHERENCE', available: false, unavailableReason: 'NO_BUDGET' }))
            .toBe('page.reports.health.no-budget')
    })
})

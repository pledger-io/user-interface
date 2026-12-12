import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import loadLocales from "../../config/prime-locale";
import FinancialHealthRepository from "../../core/repositories/financial-health.repository";
import { FinancialHealth } from "../../types/types";
import FinancialHealthCard from "./financial-health-card";

vi.mock("../../core/repositories/financial-health.repository", () => ({
    default: { get: vi.fn(), history: vi.fn() }
}))

vi.mock("../../core/repositories/i18n-repository", () => ({
    default: { get: vi.fn().mockResolvedValue({}) }
}))

vi.mock("../../context/theme-context", () => ({ useTheme: vi.fn() }))
vi.mock("react-chartjs-2", () => ({ Doughnut: () => <canvas aria-hidden="true"/> }))

const health: FinancialHealth = {
    period: '2026-12',
    score: 71,
    rating: 'GOOD',
    status: 'COMPLETE',
    windowMonths: 3,
    algorithmVersion: 1,
    currency: 'EUR',
    computedAt: '2026-12-01T00:00:00Z',
    components: [
        { type: 'SAVINGS_RATE', available: true, value: 0.1, score: 50, weight: 0.35, details: {} },
        { type: 'DEBT_TO_INCOME', available: true, value: 0, score: 100, weight: 0.35, details: {} },
        { type: 'BUDGET_ADHERENCE', available: true, value: 1.15, score: 70, weight: 0.3, details: {} }
    ]
}

const get = vi.mocked(FinancialHealthRepository.get)
const history = vi.mocked(FinancialHealthRepository.history)
const renderCard = () => render(<MemoryRouter><FinancialHealthCard/></MemoryRouter>)

describe('FinancialHealthCard', () => {
    beforeAll(loadLocales)

    beforeEach(() => {
        get.mockReset().mockResolvedValue(health)
        history.mockReset().mockResolvedValue([{ ...health, period: '2026-11', score: 64 }])
    })

    it('shows a loading status while the current score is pending', () => {
        get.mockReturnValue(new Promise(() => {}))
        renderCard()

        expect(screen.getByRole('status')).toHaveTextContent('Loading financial health')
        expect(screen.queryByRole('meter')).not.toBeInTheDocument()
    })

    it('shows the complete score, previous-month change, component scores and details link', async () => {
        renderCard()

        expect(await screen.findByText('71 / 100')).toBeInTheDocument()
        expect(screen.getByText('Good')).toBeInTheDocument()
        expect(await screen.findByText('+7 points vs. last month')).toBeInTheDocument()
        expect(history).toHaveBeenCalledWith(1)
        expect(screen.getAllByRole('meter')).toHaveLength(3)
        expect(screen.getByRole('meter', { name: 'Savings rate' })).toHaveAttribute('aria-valuenow', '50')
        expect(screen.getByRole('link', { name: 'View details' })).toHaveAttribute('href', '/reports/financial-health')
        expect(screen.queryByText('Provisional')).not.toBeInTheDocument()
    })

    it('shows the provisional badge and marks a component without a score as unavailable', async () => {
        const [savings, debt, budget] = health.components
        get.mockResolvedValue({
            ...health,
            status: 'PROVISIONAL',
            components: [savings, debt, { ...budget, available: false, unavailableReason: 'NO_BUDGET', score: null }]
        })
        history.mockResolvedValue([])
        renderCard()

        expect(await screen.findByText('Provisional')).toBeInTheDocument()
        expect(within(screen.getByText('Budget adherence').closest('li')!).getByText('Unavailable')).toBeInTheDocument()
        expect(screen.queryByRole('meter', { name: 'Budget adherence' })).not.toBeInTheDocument()
        expect(screen.queryByText(/points vs/)).not.toBeInTheDocument()
    })

    it('shows the compact empty state when there is no income', async () => {
        get.mockResolvedValue({ ...health, status: 'INSUFFICIENT_DATA', score: null, rating: null })
        renderCard()

        expect(await screen.findByText('A score will appear once you have recorded income.')).toBeInTheDocument()
        expect(screen.queryByRole('meter')).not.toBeInTheDocument()
        expect(history).not.toHaveBeenCalled()
    })

    it('shows an inline error when the score request fails', async () => {
        get.mockRejectedValue(new Error('Unavailable'))
        renderCard()

        expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load financial health.')
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('shows the score while history is pending and keeps it visible on history failure', async () => {
        const pending = Promise.withResolvers<FinancialHealth[]>()
        history.mockReturnValue(pending.promise)
        renderCard()

        expect(await screen.findByText('71 / 100')).toBeInTheDocument()
        expect(screen.queryByText(/points vs/)).not.toBeInTheDocument()

        await act(async () => pending.reject(new Error('Unavailable')))

        expect(screen.getByText('Unable to load last month’s score.')).toBeInTheDocument()
        expect(screen.getByText('71 / 100')).toBeInTheDocument()
    })
})

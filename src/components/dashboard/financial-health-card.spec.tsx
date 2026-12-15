import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FinancialHealthRepository from "../../core/repositories/financial-health.repository";
import { FinancialHealth } from "../../types/types";
import FinancialHealthCard from "./financial-health-card";

vi.mock("../../core/repositories/financial-health.repository", () => ({
    default: { get: vi.fn(), history: vi.fn() }
}))

vi.mock("../../config/prime-locale", () => ({
    i10n: (key: string) => key === 'page.dashboard.health.change' ? key + ' {change}' : key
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
    beforeEach(() => {
        get.mockReset().mockResolvedValue(health)
        history.mockReset().mockResolvedValue([{ ...health, period: '2026-11', score: 64 }])
    })

    it('shows a loading status while the current score is pending', () => {
        get.mockReturnValue(new Promise(() => {}))
        renderCard()

        expect(screen.getByRole('status')).toHaveTextContent('page.dashboard.health.loading')
        expect(screen.queryByRole('meter')).not.toBeInTheDocument()
    })

    it('shows the complete score, previous-month change, component scores and details link', async () => {
        renderCard()

        expect(await screen.findByText('71 / 100')).toBeInTheDocument()
        expect(screen.getByText('common.health.rating.good')).toBeInTheDocument()
        expect(await screen.findByText('page.dashboard.health.change +7')).toBeInTheDocument()
        expect(history).toHaveBeenCalledWith(1)
        expect(screen.getAllByRole('meter')).toHaveLength(3)
        expect(screen.getByRole('meter', { name: 'page.dashboard.health.component.savings-rate' })).toHaveAttribute('aria-valuenow', '50')
        expect(screen.getByRole('link', { name: 'page.dashboard.health.details' })).toHaveAttribute('href', '/reports/financial-health')
        expect(screen.queryByText('page.dashboard.health.provisional')).not.toBeInTheDocument()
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

        expect(await screen.findByText('page.dashboard.health.provisional')).toBeInTheDocument()
        expect(within(screen.getByText('page.dashboard.health.component.budget-adherence').closest('li')!).getByText('page.dashboard.health.component.unavailable')).toBeInTheDocument()
        expect(screen.queryByRole('meter', { name: 'page.dashboard.health.component.budget-adherence' })).not.toBeInTheDocument()
        expect(screen.queryByText(/page\.dashboard\.health\.change/)).not.toBeInTheDocument()
    })

    it('shows the compact empty state when there is no income', async () => {
        get.mockResolvedValue({ ...health, status: 'INSUFFICIENT_DATA', score: null, rating: null })
        renderCard()

        expect(await screen.findByText('page.dashboard.health.empty')).toBeInTheDocument()
        expect(screen.queryByRole('meter')).not.toBeInTheDocument()
        expect(history).not.toHaveBeenCalled()
    })

    it('shows an inline error when the score request fails', async () => {
        get.mockRejectedValue(new Error('Unavailable'))
        renderCard()

        expect(await screen.findByRole('alert')).toHaveTextContent('page.dashboard.health.error')
        expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    it('shows the score while history is pending and keeps it visible on history failure', async () => {
        const pending = Promise.withResolvers<FinancialHealth[]>()
        history.mockReturnValue(pending.promise)
        renderCard()

        expect(await screen.findByText('71 / 100')).toBeInTheDocument()
        expect(screen.queryByText(/page\.dashboard\.health\.change/)).not.toBeInTheDocument()

        await act(async () => pending.reject(new Error('Unavailable')))

        expect(screen.getByText('page.dashboard.health.history-error')).toBeInTheDocument()
        expect(screen.getByText('71 / 100')).toBeInTheDocument()
    })
})

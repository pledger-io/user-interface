import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FinancialHealthRepository from "../../core/repositories/financial-health.repository";
import { FinancialHealth } from "../../types/types";
import FinancialHealthReport from "./financial-health";

vi.mock("../../core/repositories/financial-health.repository", () => ({
    default: { get: vi.fn(), history: vi.fn() }
}))

vi.mock("../../config/prime-locale", () => ({
    i10n: (key: string) => key
}))

vi.mock("../../context/theme-context", () => ({ useTheme: vi.fn() }))
vi.mock("react-chartjs-2", () => ({ Line: () => <canvas data-testid="trend"/>, Doughnut: () => <canvas aria-hidden="true"/> }))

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
const renderReport = () => render(<MemoryRouter initialEntries={ ['/reports/financial-health/2026/12'] }>
    <Routes><Route path="/reports/financial-health/:year/:month" element={ <FinancialHealthReport/> }/></Routes>
</MemoryRouter>)

describe('FinancialHealthReport', () => {
    beforeEach(() => {
        get.mockReset().mockResolvedValue(health)
        history.mockReset().mockResolvedValue([{ ...health, period: '2026-11', score: 64 }])
    })

    it('shows loading while the report is pending', () => {
        get.mockReturnValue(new Promise(() => {}))
        history.mockReturnValue(new Promise(() => {}))
        renderReport()
        expect(screen.getByRole('status')).toHaveTextContent('page.dashboard.health.loading')
    })

    it('shows the selected month, thresholds, weights, links and history', async () => {
        renderReport()
        expect(await screen.findByText('71 / 100')).toBeVisible()
        expect(get).toHaveBeenCalledWith(2026, 12)
        expect(history).toHaveBeenCalledWith(12)
        expect(screen.getByTestId('trend')).toBeInTheDocument()
        expect(screen.getByText('20% (100)')).toBeVisible()
        expect(screen.getByText('page.reports.health.weight 30%')).toBeVisible()
        expect(screen.getByText('page.reports.health.review')).toHaveAttribute('href', '/reports/income-expense/2026/EUR')
        expect(screen.getByText('page.reports.health.debt')).toHaveAttribute('href', '/accounts/liability')
        expect(screen.getByText('page.reports.health.budget')).toHaveAttribute('href', '/budgets')
    })

    it('explains provisional scores', async () => {
        get.mockResolvedValue({ ...health, status: 'PROVISIONAL' })
        renderReport()
        expect(await screen.findByText('page.dashboard.health.provisional')).toHaveAttribute('title', 'page.reports.health.final')
    })

    it('links to income entry for insufficient data', async () => {
        get.mockResolvedValue({ ...health, status: 'INSUFFICIENT_DATA', score: null, rating: null })
        history.mockResolvedValue([])
        renderReport()
        expect(await screen.findByText('page.reports.health.income')).toHaveAttribute('href', '/transactions/income-expense')
        expect(screen.getByText('page.reports.health.insufficient')).toBeVisible()
        expect(screen.queryByTestId('trend')).toBeNull()
    })

    it('links to initial setup when there is no budget', async () => {
        get.mockResolvedValue({ ...health, components: [{
            ...health.components[2], available: false, unavailableReason: 'NO_BUDGET', value: null, score: null, weight: 0
        }] })
        renderReport()
        expect(await screen.findByText('page.reports.health.setup')).toHaveAttribute('href', '/budgets/first-setup')
    })
})

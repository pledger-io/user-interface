import { Icon } from "@iconify-icon/react";
import { useLocalStorage } from "primereact/hooks";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import { i10n } from "../../config/prime-locale";
import FinancialHealthRepository from "../../core/repositories/financial-health.repository";
import { SupportedLocales } from "../../core/repositories/i18n-repository";
import { FinancialHealth, HealthComponent } from "../../types/types";
import Loading from "../layout/loading.component";
import ScoreGauge from "../reports/financial-health/ScoreGauge";
import { healthRatings } from "../reports/financial-health/utils";

type HealthState =
    | { status: 'loading' | 'error' }
    | { status: 'loaded', health: FinancialHealth }

const componentLabels = {
    SAVINGS_RATE: 'page.dashboard.health.component.savings-rate',
    DEBT_TO_INCOME: 'page.dashboard.health.component.debt-to-income',
    BUDGET_ADHERENCE: 'page.dashboard.health.component.budget-adherence'
} satisfies Record<HealthComponent['type'], string>

const ComponentBar = ({ component }: { component: HealthComponent }) => {
    const label = i10n(componentLabels[component.type])
    const score = component.available ? component.score : null

    return <li className="min-w-0">
        <div className="flex flex-wrap justify-between gap-x-2 text-sm">
            <span>{ label }</span>
            <span className="text-muted tabular-nums">
                { score ?? i10n('page.dashboard.health.component.unavailable') }
            </span>
        </div>
        { score !== null && <div role="meter" aria-label={ label }
            aria-valuemin={ 0 } aria-valuemax={ 100 } aria-valuenow={ score }
            className="mt-1 h-2 overflow-hidden rounded-full bg-separator">
            <div className="h-full rounded-full bg-info" style={ { width: `${ score }%` } }/>
        </div> }
    </li>
}

const FinancialHealthCard = () => {
    const titleId = useId()
    const [language] = useLocalStorage<SupportedLocales>('en', 'language')
    const [state, setState] = useState<HealthState>({ status: 'loading' })
    const [previousScore, setPreviousScore] = useState<number | null>(null)
    const [historyError, setHistoryError] = useState(false)

    useEffect(() => {
        let mounted = true
        const load = async () => {
            let health: FinancialHealth
            try {
                health = await FinancialHealthRepository.get()
            } catch {
                if (mounted) setState({ status: 'error' })
                return
            }

            if (!mounted) return
            setState({ status: 'loaded', health })

            if (health.status === 'INSUFFICIENT_DATA' || health.score === null) return
            try {
                const [previous] = await FinancialHealthRepository.history(1)
                if (mounted) setPreviousScore(previous?.score ?? null)
            } catch {
                if (mounted) setHistoryError(true)
            }
        }

        void load()
        return () => {
            mounted = false
        }
    }, [])

    const health = state.status === 'loaded' ? state.health : null
    const rating = health?.rating ? healthRatings[health.rating] : null

    return <section aria-labelledby={ titleId } className="rounded-lg border border-separator bg-background p-4">
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id={ titleId } className="text-lg font-semibold">{ i10n('page.dashboard.health.title') }</h2>
            { health && <Link className="text-sm underline" to="/reports/financial-health">
                { i10n('page.dashboard.health.details') }
            </Link> }
        </header>

        { state.status === 'loading' && <div role="status" className="mt-2 flex items-center gap-2 text-sm text-muted">
            <span aria-hidden="true"><Loading/></span>
            { i10n('page.dashboard.health.loading') }
        </div> }
        { state.status === 'error' && <p role="alert" className="mt-2 text-sm">
            { i10n('page.dashboard.health.error') }
        </p> }
        { health?.status === 'INSUFFICIENT_DATA' && <p className="mt-2 text-sm text-muted">
            { i10n('page.dashboard.health.empty') }
        </p> }
        { health && health.status !== 'INSUFFICIENT_DATA' && health.score !== null && health.rating && rating &&
            <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr] md:items-center md:gap-8">
                <div className="flex min-w-0 flex-col items-start gap-1">
                    <ScoreGauge score={ health.score } rating={ health.rating }/>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-medium">
                            <Icon icon={ rating.icon } aria-hidden="true"/>
                            { i10n(rating.label) }
                        </span>
                        { health.status === 'PROVISIONAL' && <span
                            className="rounded-full bg-(--ui-badge-bg) px-2 py-0.5 text-xs font-semibold text-(--ui-badge-color)">
                            { i10n('page.dashboard.health.provisional') }
                        </span> }
                    </div>
                    <div aria-live="polite" className="text-sm text-muted">
                        { previousScore !== null && i10n('page.dashboard.health.change').replace(
                            '{change}', new Intl.NumberFormat(language, { signDisplay: 'exceptZero' }).format(health.score - previousScore)
                        ) }
                        { historyError && i10n('page.dashboard.health.history-error') }
                    </div>
                </div>
                <ul className="grid gap-3 md:grid-cols-3">
                    { health.components.map(component => <ComponentBar key={ component.type } component={ component }/>) }
                </ul>
            </div> }
    </section>
}

export default FinancialHealthCard

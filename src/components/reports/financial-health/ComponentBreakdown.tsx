import { useLocalStorage } from "primereact/hooks";
import { Link } from "react-router";
import { i10n } from "../../../config/prime-locale";
import { FinancialHealth } from "../../../types/types";
import { metrics, tipKey } from "./utils";

const ComponentBreakdown = ({ health }: { health: FinancialHealth }) => {
    const [language] = useLocalStorage('en', 'language')
    const percent = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 1 })
    const links = {
        SAVINGS_RATE: [`/reports/income-expense/${health.period.slice(0, 4)}/${health.currency}`, 'review'],
        DEBT_TO_INCOME: ['/accounts/liability', 'debt'],
        BUDGET_ADHERENCE: ['/budgets', 'budget']
    }
    return <div className="grid gap-4 md:grid-cols-3">
        { health.components.map(component => {
            const { type, available, value, score, weight, unavailableReason } = component
            const { key, worst, best } = metrics[type]
            const [to, action] = unavailableReason === 'NO_BUDGET' ? ['/budgets/first-setup', 'setup']
                : unavailableReason === 'NO_INCOME' ? ['/transactions/income-expense', 'income'] : links[type]
            const label = i10n('page.dashboard.health.component.' + key)
            return <article key={ type } className="flex flex-col gap-3 rounded-lg border border-separator bg-background p-4">
                <h2 className="font-semibold">{ label }</h2>
                { available && value != null && score != null ? <>
                    <div className="flex items-baseline justify-between tabular-nums">
                        <strong className="text-2xl">{ percent.format(value) }</strong>
                        <span>{ score } / 100</span>
                    </div>
                    <div>
                        <progress aria-label={ label } className="block h-2 w-full" value={ score } max={ 100 }/>
                        <div className="mt-1 flex justify-between text-xs text-muted">
                            <span>{ percent.format(worst) } (0)</span>
                            <span>{ percent.format(best) } (100)</span>
                        </div>
                    </div>
                    <p className="text-sm">{ i10n('page.reports.health.weight') } { percent.format(weight) }</p>
                </> : <strong>{ i10n('page.dashboard.health.component.unavailable') }</strong> }
                <p className="text-sm text-muted">{ i10n(tipKey(component)) }</p>
                <Link className="mt-auto underline" to={ to }>{ i10n('page.reports.health.' + action) }</Link>
            </article>
        }) }
    </div>
}

export default ComponentBreakdown

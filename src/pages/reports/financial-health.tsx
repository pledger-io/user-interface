import { Icon } from "@iconify-icon/react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import BreadCrumbItem from "../../components/breadcrumb/breadcrumb-item.component";
import BreadCrumbMenu from "../../components/breadcrumb/breadcrumb-menu.component";
import BreadCrumbs from "../../components/breadcrumb/breadcrumb.component";
import YearMonthComponent from "../../components/layout/dropdown/year-month.component";
import ComponentBreakdown from "../../components/reports/financial-health/ComponentBreakdown";
import HealthTrendChart from "../../components/reports/financial-health/HealthTrendChart";
import ScoreGauge from "../../components/reports/financial-health/ScoreGauge";
import { healthRatings } from "../../components/reports/financial-health/utils";
import { i10n } from "../../config/prime-locale";
import FinancialHealthRepository from "../../core/repositories/financial-health.repository";
import { FinancialHealth } from "../../types/types";

const MethodologyPanel = ({ months }: { months: number }) => <details className="rounded-lg border border-separator p-4">
    <summary className="cursor-pointer font-semibold">{ i10n('page.reports.health.method') }</summary>
    <p className="mt-2">{ i10n('page.reports.health.formula').replace('{months}', String(months)) }</p>
</details>

const MonthlyReport = ({ year, month }: { year: number, month: number }) => {
    const [health, setHealth] = useState<FinancialHealth | null>()
    useEffect(() => {
        let active = true
        FinancialHealthRepository.get(year, month).then(
            result => { if (active) setHealth(result) },
            () => { if (active) setHealth(null) }
        )
        return () => { active = false }
    }, [year, month])

    if (health === undefined) return <p role="status">{ i10n('page.dashboard.health.loading') }</p>
    if (!health) return <p role="alert">{ i10n('page.dashboard.health.error') }</p>

    const badge = "rounded-full bg-(--ui-badge-bg) px-3 py-1 text-sm text-(--ui-badge-color)"
    const rating = health.rating && healthRatings[health.rating]
    return <>
        <header className="flex flex-wrap items-center gap-4 rounded-lg border border-separator bg-background p-4">
            { health.status === 'INSUFFICIENT_DATA' || health.score == null || !rating ? <>
                <span className={ badge }>{ i10n('page.reports.health.insufficient') }</span>
                <p>{ i10n('page.dashboard.health.empty') }</p>
                <Link className="underline" to="/transactions/income-expense">{ i10n('page.reports.health.income') }</Link>
            </> : <>
                <ScoreGauge score={ health.score } rating={ health.rating! }/>
                <span className="inline-flex items-center gap-2 text-xl font-semibold">
                    <Icon icon={ rating.icon } aria-hidden="true"/>{ i10n(rating.label) }
                </span>
                { health.status === 'PROVISIONAL' && <span className={ badge } title={ i10n('page.reports.health.final') }>
                    { i10n('page.dashboard.health.provisional') }
                </span> }
            </> }
        </header>
        { health.status !== 'INSUFFICIENT_DATA' && <ComponentBreakdown health={ health }/> }
        <MethodologyPanel months={ health.windowMonths }/>
    </>
}

const FinancialHealthReport = () => {
    const [now] = useState(() => new Date())
    const params = useParams()
    const year = Number(params.year ?? now.getFullYear())
    const month = Number(params.month ?? now.getMonth() + 1)
    const navigate = useNavigate()
    return <>
        <BreadCrumbs>
            <BreadCrumbItem label="page.title.reports.default"/>
            <BreadCrumbItem label="page.dashboard.health.title"/>
            <BreadCrumbMenu>
                <YearMonthComponent selected={ { year, month } } maxDate={ now }
                    onChange={ date => navigate(`/reports/financial-health/${date.year}/${date.month}`) }/>
            </BreadCrumbMenu>
        </BreadCrumbs>
        <div className="mt-4 grid gap-4 px-2">
            <MonthlyReport key={ `${year}-${month}` } year={ year } month={ month }/>
            <HealthTrendChart/>
        </div>
    </>
}

export default FinancialHealthReport

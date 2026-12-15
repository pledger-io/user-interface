import { Icon } from "@iconify-icon/react";
import { Plugin } from "chart.js";
import { useEffect, useState } from "react";
import { Line } from "react-chartjs-2";
import { i10n } from "../../../config/prime-locale";
import { useTheme } from "../../../context/theme-context";
import FinancialHealthRepository from "../../../core/repositories/financial-health.repository";
import { FinancialHealth, HealthRating } from "../../../types/types";
import { healthRatings } from "./utils";

const bands: [HealthRating, number, number][] = [
    ['AT_RISK', 0, 40], ['FAIR', 40, 60], ['GOOD', 60, 80], ['EXCELLENT', 80, 100]
]

const background: Plugin<'line'> = {
    id: 'health-bands',
    beforeDraw({ canvas, ctx, chartArea, scales: { y } }) {
        const styles = getComputedStyle(canvas)
        ctx.save()
        for (const [rating, low, high] of bands) {
            ctx.globalAlpha = rating === 'EXCELLENT' ? 0.24 : 0.12
            ctx.fillStyle = styles.getPropertyValue(healthRatings[rating].color).trim()
            const top = y.getPixelForValue(high)
            ctx.fillRect(chartArea.left, top, chartArea.width, y.getPixelForValue(low) - top)
        }
        ctx.restore()
    }
}

const HealthTrendChart = () => {
    useTheme()
    const [history, setHistory] = useState<FinancialHealth[] | null>()
    useEffect(() => {
        let active = true
        FinancialHealthRepository.history(12).then(
            data => { if (active) setHistory([...data].sort((a, b) => a.period.localeCompare(b.period)).slice(-12)) },
            () => { if (active) setHistory(null) }
        )
        return () => { active = false }
    }, [])

    if (history === undefined) return null
    if (!history) return <p role="alert">{ i10n('page.reports.health.history-error') }</p>
    return <section className="min-w-0 rounded-lg border border-separator bg-background p-4">
        <h2 className="mb-3 font-semibold">{ i10n('page.reports.health.trend') }</h2>
        { history.some(item => item.score != null) ? <>
            <div className="relative h-56">
                <Line plugins={ [background] } aria-label={ history.map(item => item.period + ' ' + (item.score ?? '–')).join(', ') }
                    data={ {
                        labels: history.map(item => item.period),
                        datasets: [{
                            data: history.map(item => item.score),
                            borderColor: ({ chart }) => getComputedStyle(chart.canvas).color,
                            pointBackgroundColor: ({ chart }) => getComputedStyle(chart.canvas).color
                        }]
                    } }
                    options={ {
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: { y: { min: 0, max: 100, ticks: { stepSize: 20 } } }
                    } }/>
            </div>
            <ul className="mt-2 flex flex-wrap justify-center gap-4 text-sm">
                { bands.map(([rating, low, high]) => <li key={ rating } className="flex items-center gap-1">
                    <Icon aria-hidden="true" icon={ healthRatings[rating].icon } style={ { color: `var(${healthRatings[rating].color})` } }/>
                    { i10n(healthRatings[rating].label) } { low }–{ high === 100 ? high : high - 1 }
                </li>) }
            </ul>
        </> : <p>{ i10n('page.reports.health.history-empty') }</p> }
    </section>
}

export default HealthTrendChart

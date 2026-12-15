import { ChartOptions } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { DefaultChartConfig } from "../../../config/global-chart-config";
import { useTheme } from "../../../context/theme-context";
import { HealthRating } from "../../../types/types";
import { healthRatings } from "./utils";

const options: ChartOptions<'doughnut'> = {
    ...DefaultChartConfig.doughnut,
    rotation: -90,
    circumference: 180,
    cutout: '78%',
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } }
}

const ScoreGauge = ({ score, rating }: { score: number, rating: HealthRating }) => {
    useTheme()
    return <div className="relative h-20 w-40 max-w-full">
        <Doughnut aria-hidden="true" options={ options } data={ {
            datasets: [{
                data: [score, 100 - score],
                backgroundColor: ({ chart, dataIndex }) => getComputedStyle(chart.canvas)
                    .getPropertyValue(dataIndex === 0 ? healthRatings[rating].color : '--app-border-color').trim(),
                borderWidth: 0
            }]
        } }/>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 text-center text-2xl font-semibold tabular-nums">
            { score } / 100
        </span>
    </div>
}

export default ScoreGauge

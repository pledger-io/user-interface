import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import ScoreGauge from "./ScoreGauge";

vi.mock("../../../context/theme-context", () => ({ useTheme: vi.fn() }))
vi.mock("react-chartjs-2", () => ({
    Doughnut: ({ data, options }) => <canvas data-testid="gauge" data-values={ data.datasets[0].data.join(',') }
        data-angle={ options.circumference }/>
}))

it.each([0, 71, 100])('renders a half doughnut and readable score for %i', score => {
    render(<ScoreGauge score={ score } rating="GOOD"/>)
    expect(screen.getByText(score + ' / 100')).toBeVisible()
    expect(screen.getByTestId('gauge')).toHaveAttribute('data-angle', '180')
    expect(screen.getByTestId('gauge')).toHaveAttribute('data-values', score + ',' + (100 - score))
})

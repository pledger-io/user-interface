import { HealthRating } from "../../../types/types";

export const healthRatings = {
    AT_RISK: { color: '--warning-color', icon: 'mdi:alert-octagon-outline', label: 'common.health.rating.at-risk' },
    FAIR: { color: '--info-color', icon: 'mdi:information-outline', label: 'common.health.rating.fair' },
    GOOD: { color: '--success-color', icon: 'mdi:check-circle-outline', label: 'common.health.rating.good' },
    EXCELLENT: { color: '--success-color', icon: 'mdi:star-circle-outline', label: 'common.health.rating.excellent' }
} satisfies Record<HealthRating, { color: string, icon: string, label: string }>

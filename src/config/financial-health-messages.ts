import { SupportedLocales } from "../core/repositories/i18n-repository";

const financialHealthMessages: Record<SupportedLocales, Record<string, string>> = {
    en: {
        'page.dashboard.health.title': "Financial health",
        'page.dashboard.health.loading': "Loading financial health…",
        'page.dashboard.health.error': "Unable to load financial health.",
        'page.dashboard.health.history-error': "Unable to load last month’s score.",
        'page.dashboard.health.empty': "A score will appear once you have recorded income.",
        'page.dashboard.health.provisional': "Provisional",
        'page.dashboard.health.details': "View details",
        'page.dashboard.health.change': "{change} points vs. last month",
        'page.dashboard.health.component.savings-rate': "Savings rate",
        'page.dashboard.health.component.debt-to-income': "Debt-to-income",
        'page.dashboard.health.component.budget-adherence': "Budget adherence",
        'page.dashboard.health.component.unavailable': "Unavailable",
        'common.health.rating.at-risk': "At risk",
        'common.health.rating.fair': "Fair",
        'common.health.rating.good': "Good",
        'common.health.rating.excellent': "Excellent"
    },
    nl: {
        'page.dashboard.health.title': "Financiële gezondheid",
        'page.dashboard.health.loading': "Financiële gezondheid laden…",
        'page.dashboard.health.error': "Financiële gezondheid kon niet worden geladen.",
        'page.dashboard.health.history-error': "De score van vorige maand kon niet worden geladen.",
        'page.dashboard.health.empty': "Zodra je inkomsten hebt geregistreerd, verschijnt hier een score.",
        'page.dashboard.health.provisional': "Voorlopig",
        'page.dashboard.health.details': "Details bekijken",
        'page.dashboard.health.change': "{change} punten ten opzichte van vorige maand",
        'page.dashboard.health.component.savings-rate': "Spaarquote",
        'page.dashboard.health.component.debt-to-income': "Schuld-inkomensverhouding",
        'page.dashboard.health.component.budget-adherence': "Budgetnaleving",
        'page.dashboard.health.component.unavailable': "Niet beschikbaar",
        'common.health.rating.at-risk': "Risicovol",
        'common.health.rating.fair': "Redelijk",
        'common.health.rating.good': "Goed",
        'common.health.rating.excellent': "Uitstekend"
    },
    de: {
        'page.dashboard.health.title': "Finanzielle Gesundheit",
        'page.dashboard.health.loading': "Finanzielle Gesundheit wird geladen…",
        'page.dashboard.health.error': "Die finanzielle Gesundheit konnte nicht geladen werden.",
        'page.dashboard.health.history-error': "Die Punktzahl des Vormonats konnte nicht geladen werden.",
        'page.dashboard.health.empty': "Sobald du Einnahmen erfasst hast, erscheint hier eine Punktzahl.",
        'page.dashboard.health.provisional': "Vorläufig",
        'page.dashboard.health.details': "Details ansehen",
        'page.dashboard.health.change': "{change} Punkte gegenüber dem Vormonat",
        'page.dashboard.health.component.savings-rate': "Sparquote",
        'page.dashboard.health.component.debt-to-income': "Schulden-Einkommens-Verhältnis",
        'page.dashboard.health.component.budget-adherence': "Budgeteinhaltung",
        'page.dashboard.health.component.unavailable': "Nicht verfügbar",
        'common.health.rating.at-risk': "Gefährdet",
        'common.health.rating.fair': "Mäßig",
        'common.health.rating.good': "Gut",
        'common.health.rating.excellent': "Ausgezeichnet"
    }
}

export default financialHealthMessages

import RestApi from "./rest-api";
import { FinancialHealth } from "../../types/types";

const FinancialHealthRepository = (api => ({
    get: (year?: number, month?: number): Promise<FinancialHealth> =>
        api.get('financial-health', { params: { year, month } }),
    history: (months: number): Promise<FinancialHealth[]> =>
        api.get('financial-health/history', { params: { months } })
}))(RestApi)

export default FinancialHealthRepository

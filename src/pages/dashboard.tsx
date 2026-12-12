import React from "react";
import BreadCrumbItem from "../components/breadcrumb/breadcrumb-item.component";
import BreadCrumbs from "../components/breadcrumb/breadcrumb.component";
import BalanceChart from "../components/dashboard/balance-chart";
import BudgetBalance from "../components/dashboard/budget-balance";
import CategoriesBalance from "../components/dashboard/categories-balance";
import FinancialHealthCard from "../components/dashboard/financial-health-card";
import Summary from "../components/dashboard/summary";
import Grid from "../components/layout/grid.component";
import DateRangeService from "../service/date-range.service";

const DASHBOARD_DAYS = 90

const range = DateRangeService.previousDays(DASHBOARD_DAYS)
const compareRange = range.before(DASHBOARD_DAYS)

const Dashboard = () => {

  return <>
    <BreadCrumbs>
      <BreadCrumbItem label='page.nav.dashboard'/>
    </BreadCrumbs>
    <div className="px-2 flex flex-col gap-6 pb-4">
      <Summary range={ range } compareRange={ compareRange }/>
      <FinancialHealthCard/>

      <section className="flex flex-col gap-4" aria-label="dashboard-charts">
        <BalanceChart range={ range }/>

        <Grid type='column' minWidth='35em'>
          <BudgetBalance range={ range }/>
          <CategoriesBalance range={ range }/>
        </Grid>
      </section>
    </div>
  </>
}

export default Dashboard

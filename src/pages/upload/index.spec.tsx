import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import SectionLocalNav from "../../components/layout/section-local-nav";
import { ImportReviewProvider } from "../../context/import-review-context";
import { NotificationProvider } from "../../context/notification-context";
import { sectionDestinationsFor } from "../../navigation/sections";
import { AutomaticImportSource } from "../../types/types";
import BatchOverview from ".";

vi.mock('../../config/prime-locale', () => ({
  i10n: (key: string) => ({
    'page.import.accounts': '{count} accounts to review',
    'page.import.review.multiple': '{count} transactions',
    'page.import.behindReview': '{count} queued behind review'
  }[key] || key)
}))

const job = { slug: 'file', source: 'CSV', created: '2026-03-07', targetAccountId: 7, status: 'REVIEW', pendingDecisions: 2 }
const bank = {
  name: 'ING',
  accountName: 'Household',
  lastCheck: '2026-03-09T06:00:00',
  lastCompletedImport: '2026-03-01T06:02:00',
  backlog: 26,
  awaitingReview: true
}

const openHistory = (jobs: typeof job[], pendingDecisions: number, automaticSources?: AutomaticImportSource[]) => {
  mockedAxios.get.mockReset().mockImplementation(async (url: string) => {
    switch (url) {
      case 'batch-importer': return { data: { content: jobs, info: { records: jobs.length }, automaticSources } }
      case 'batch-importer/account-review': return { data: { pendingDecisions, affectedTransactions: 24, decisions: [] } }
      case 'accounts?offset=0&numberOfResults=9999': return { data: { content: [{ id: 7, name: 'Household' }] } }
      default: throw new Error(url)
    }
  })
  render(<MemoryRouter initialEntries={ ['/upload'] }>
    <NotificationProvider>
      <ImportReviewProvider active>
        <SectionLocalNav destinations={ sectionDestinationsFor('transactions') }/>
        <BatchOverview/>
      </ImportReviewProvider>
    </NotificationProvider>
  </MemoryRouter>)
}

describe('Import history', () => {
  it('counts shared decisions once across sources and keeps a blocked import visible after a successful check', async () => {
    openHistory([
      job,
      { ...job, source: 'ING', slug: 'bank' },
      { ...job, source: 'ING', slug: 'done', status: 'COMPLETED', pendingDecisions: 0 }
    ], 3, [bank])

    expect(await screen.findByText('3 accounts to review')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /page.title.import.overview/, current: 'page' })).toHaveTextContent('3')
    expect(screen.getByText(/24 transactions/)).toBeInTheDocument()
    expect(screen.getByText('page.import.review.all')).toHaveAttribute('href', '/upload/review')
    expect(screen.getAllByText('page.import.review').map(link => link.getAttribute('href')))
      .toEqual(['/upload/file/analyze', '/upload/bank/analyze'])
    expect(screen.getByText('page.import.results')).toHaveAttribute('href', '/upload/done/result')
    expect(await screen.findAllByText('Household')).toHaveLength(3)
    expect(screen.getAllByText('2 accounts to review')).toHaveLength(2)

    const source = within(screen.getByText('ING · Household').closest('tr')!)
    expect(source.getByText(/3\/9\/2026/)).toBeInTheDocument()
    expect(source.getByText(/3\/1\/2026/)).toBeInTheDocument()
    expect(source.getByText('26 queued behind review')).toBeInTheDocument()
    expect(source.queryByText('page.import.current')).not.toBeInTheDocument()
    expect(mockedAxios.get).toHaveBeenCalledTimes(3)
  })

  it('hides the automatic section, badge and review actions for file-only imports with no decisions', async () => {
    openHistory(['SETUP', 'QUEUED', 'IMPORTING', 'FAILED'].map(status => ({
      ...job, slug: status, status, pendingDecisions: 0
    })), 0)

    expect(await screen.findByText('page.import.configure')).toHaveAttribute('href', '/upload/SETUP/analyze')
    expect(screen.getByText('page.import.status.QUEUED')).toBeInTheDocument()
    expect(screen.getByText('page.import.status.IMPORTING')).toBeInTheDocument()
    expect(screen.getByText('page.import.status.FAILED')).toBeInTheDocument()
    expect(screen.queryByText('page.import.automatic')).not.toBeInTheDocument()
    expect(screen.queryByText('page.import.review.all')).not.toBeInTheDocument()
    expect(screen.queryByText('page.import.review')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /page.title.import.overview/, current: 'page' })).toHaveTextContent(/^page.title.import.overview$/)
  })

  it('keeps review visible even when no further transactions have arrived', async () => {
    openHistory([{ ...job, source: 'ING' }], 2, [{ ...bank, backlog: 0, lastCompletedImport: undefined }])
    expect(await screen.findByText('page.import.awaitingReview')).toBeInTheDocument()
    expect(screen.queryByText('page.import.current')).not.toBeInTheDocument()
  })
})

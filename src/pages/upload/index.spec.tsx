import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import SectionLocalNav from "../../components/layout/section-local-nav";
import { ImportReviewProvider } from "../../context/import-review-context";
import { NotificationProvider } from "../../context/notification-context";
import { sectionDestinationsFor } from "../../navigation/sections";
import BankConnectionView from "./bank-connection";
import BatchOverview from ".";

vi.mock('../../config/prime-locale', () => ({
  i10n: (key: string) => ({
    'page.import.accounts': '{count} accounts to review',
    'page.import.review.multiple': '{count} transactions',
    'page.import.behindReview': '{count} queued behind review'
  }[key] || key)
}))

const job = { slug: 'file', source: 'CSV', created: '2026-03-07', targetAccountId: 7, status: 'REVIEW', pendingDecisions: 2 }
const bankJob = { ...job, source: 'RemoteBankImportProvider', config: { name: '••1234' }, slug: 'bank' }
const bank = {
  id: 4, accountId: 7, maskedNumber: '••1234', currency: 'EUR',
  checkedAt: '2026-03-09T06:00:00', backlog: 15 + 4 + 7
}

const openHistory = (jobs: typeof job[], pendingDecisions: number, links: (typeof bank & { collecting?: boolean, retryAt?: string })[] = [], status = 'ACTIVE') => {
  mockedAxios.get.mockReset().mockImplementation(async (url: string) => {
    switch (url) {
      case 'batch-importer': return { data: { content: jobs, info: { records: jobs.length } } }
      case 'bank-connections': return { data: links.length ? [{ id: 3, provider: 'ING', status, links }] : [] }
      case 'batch-importer/account-review': return { data: { pendingDecisions, affectedTransactions: 24, decisions: [] } }
      case 'accounts?offset=0&numberOfResults=9999': return { data: { content: [{ id: 7, name: 'Household' }] } }
      default: throw new Error(url)
    }
  })
  render(<MemoryRouter initialEntries={ ['/upload'] }>
    <NotificationProvider>
      <ImportReviewProvider active>
        <SectionLocalNav destinations={ sectionDestinationsFor('transactions') }/>
        <Routes>
          <Route path='/upload' element={ <BatchOverview/> }/>
          <Route path='/upload/bank/:linkId/manage' element={ <BankConnectionView/> }/>
        </Routes>
      </ImportReviewProvider>
    </NotificationProvider>
  </MemoryRouter>)
}

describe('Import history', () => {
  it('counts shared decisions once across sources and keeps a blocked import visible after a successful check', async () => {
    openHistory([
      job,
      bankJob,
      { ...bankJob, finished: '2026-03-01', slug: 'done', status: 'COMPLETED', pendingDecisions: 0 }
    ], 3, [bank])

    expect(await screen.findByText('3 accounts to review')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /page.title.import.overview/, current: 'page' })).toHaveTextContent('3')
    expect(screen.getByText(/24 transactions/)).toBeInTheDocument()
    expect(screen.getByText('page.import.review.all')).toHaveAttribute('href', '/upload/review')
    expect(screen.getAllByText('page.import.review').filter(link => !link.closest('section')).map(link => link.getAttribute('href')))
      .toEqual(['/upload/file/analyze', '/upload/bank/analyze'])
    expect(screen.getByText('page.import.results')).toHaveAttribute('href', '/upload/done/result')
    await waitFor(() => expect(screen.getAllByText('Household')).toHaveLength(4))
    expect(screen.getAllByText('2 accounts to review')).toHaveLength(2)

    const source = within(screen.getByText(/ING · ••1234/).closest('tr')!)
    expect(source.getByText(/3\/9\/2026/)).toBeInTheDocument()
    expect(source.getByText(/3\/1\/2026/)).toBeInTheDocument()
    expect(source.getByText('26 queued behind review')).toBeInTheDocument()
    expect(source.queryByText('page.import.current')).not.toBeInTheDocument()
    expect(source.getByText('page.import.review')).toHaveAttribute('href', '/upload/bank/analyze')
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
    openHistory([bankJob], 2, [{ ...bank, backlog: 0 }])
    expect(await screen.findByText('page.import.awaitingReview')).toBeInTheDocument()
    expect(screen.queryByText('page.bank.noQueue')).not.toBeInTheDocument()
  })

  it('refreshes the backlog and completed date independently of the visible history page', async () => {
    openHistory([job], 0, [bank])
    let waiting = true
    mockedAxios.get.mockImplementation(async (url: string, settings: any) => {
      if (url === 'bank-connections') return { data: [{
        id: 3, provider: 'ING', status: 'ACTIVE', links: [{ ...bank, backlog: waiting ? 26 : 0 }]
      }] }
      if (url === 'batch-importer/account-review') return { data: { pendingDecisions: waiting ? 1 : 0 } }
      if (url === 'batch-importer') {
        const completed = { ...bankJob, slug: 'old', status: 'COMPLETED', finished: waiting ? '2026-03-01' : '2026-03-10' }
        const content = settings.params.numberOfResults === 100
          ? waiting ? [bankJob, completed] : [completed]
          : []
        return { data: { content, info: { records: content.length } } }
      }
      return { data: { content: [{ id: 7, name: 'Household' }] } }
    })
    fireEvent.click(await screen.findByText('page.bank.refresh'))
    expect(await screen.findByText('26 queued behind review')).toBeInTheDocument()
    expect(screen.getByText(/3\/1\/2026/)).toBeInTheDocument()
    waiting = false
    fireEvent.click(screen.getByText('page.bank.refresh'))
    expect(await screen.findByText('page.bank.noQueue')).toBeInTheDocument()
    expect(screen.getByText(/3\/10\/2026/)).toBeInTheDocument()
    expect(screen.queryByText('26 queued behind review')).not.toBeInTheDocument()
  })

  it('keeps new bank jobs out of the CSV configuration flow', async () => {
    openHistory([{ ...bankJob, status: 'SETUP', pendingDecisions: 0 }], 0)
    expect(await screen.findByText('page.import.status.QUEUED')).toBeInTheDocument()
    expect(screen.queryByText('page.import.configure')).not.toBeInTheDocument()
  })

  it('shows retry and account review independently on the management page', async () => {
    openHistory([bankJob], 2, [{ ...bank, retryAt: '2026-03-10T10:00:00Z' }])
    fireEvent.click(await screen.findByText('page.bank.manage'))
    expect(await screen.findByText('page.bank.retry')).toBeInTheDocument()
    expect(screen.getByText('page.import.review.title')).toHaveAttribute('href', '/upload/bank/analyze')
    expect(screen.getByText('2 accounts to review')).toBeInTheDocument()
    fireEvent.click(screen.getByText('page.bank.disconnect'))
    fireEvent.click(within(await screen.findByRole('dialog')).getByText('common.action.cancel'))
    expect(mockedAxios.delete).not.toHaveBeenCalled()
  })

  it('requests one import of queued transactions without fetching from a bank', async () => {
    const links = [bank, { ...bank, id: 5, maskedNumber: '••5678' }]
    openHistory([], 0, links)
    let finish!: () => void
    mockedAxios.post.mockReset().mockImplementationOnce(() => new Promise(resolve => {
      finish = () => resolve({ data: { status: 'success' } })
    }))
    const button = await screen.findByRole('button', { name: 'page.bank.importQueued' })
    fireEvent.click(button)
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(mockedAxios.post).toHaveBeenCalledExactlyOnceWith('bank-connections/refresh', undefined, {})
    links[0] = { ...bank, backlog: 0 }
    finish()
    expect(await screen.findByText('page.bank.importRequested')).toBeInTheDocument()
    expect(await screen.findByText('page.bank.noQueue')).toBeInTheDocument()
  })

  it('fetches the selected connection from the overview even when another bank is collecting', async () => {
    mockedAxios.post.mockReset().mockResolvedValueOnce({ data: { status: 'success' } })
    openHistory([], 0, [bank])
    await screen.findByText('page.bank.manage')
    const get = mockedAxios.get.getMockImplementation()!
    mockedAxios.get.mockImplementation(async (url: string, settings: any) => {
      if (url !== 'bank-connections') return get(url, settings)
      return { data: [
        { id: 3, provider: 'ING', status: 'ACTIVE', links: [{ ...bank, collecting: true }] },
        { id: 9, provider: 'Other', status: 'ACTIVE', links: [{ ...bank, id: 12, maskedNumber: '••5555' }] }
      ] }
    })
    fireEvent.click(screen.getByText('page.bank.refresh'))
    const row = within((await screen.findByText(/••5555/)).closest('tr')!)
    fireEvent.click(row.getByText('page.bank.check'))
    expect(await screen.findByText('page.bank.requested')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenCalledExactlyOnceWith('bank-connections/9/refresh', undefined, {})
  })

  it('keeps status refresh read-only and allows retrying a failed manual check', async () => {
    mockedAxios.post.mockReset().mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce({ data: { status: 'success' } })
    openHistory([], 0, [bank])
    fireEvent.click(await screen.findByText('page.bank.manage'))
    fireEvent.click(await screen.findByText('page.bank.refresh'))
    fireEvent.click(await screen.findByRole('button', { name: 'page.bank.check' }))
    expect(await screen.findByText('page.bank.checkError')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenCalledExactlyOnceWith('bank-connections/3/refresh', undefined, {})
    fireEvent.click(await screen.findByRole('button', { name: 'page.bank.check' }))
    expect(await screen.findByText('page.bank.requested')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenCalledTimes(2)
  })

  it('prevents duplicate checks while collection is in progress', async () => {
    openHistory([], 0, [{ ...bank, collecting: true }])
    expect(await screen.findByRole('button', { name: 'page.bank.importQueued' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'page.bank.check' })).toBeDisabled()
    fireEvent.click(screen.getByText('page.bank.manage'))
    expect(await screen.findByRole('button', { name: 'page.bank.check' })).toBeDisabled()
  })

  it('offers recovery before the first import and hides the panel after disconnect', async () => {
    const links = [bank, { ...bank, id: 5, maskedNumber: '••5678' }]
    openHistory([], 0, links, 'EXPIRED')
    fireEvent.click((await screen.findAllByText('page.bank.reconnect'))[0])
    const reconnect = await screen.findByRole('button', { name: 'page.bank.reconnect' })
    expect(screen.getByText('page.bank.required')).toBeInTheDocument()
    expect(screen.queryByText('page.bank.check')).not.toBeInTheDocument()
    mockedAxios.post.mockReset().mockResolvedValueOnce({ data: {} }).mockResolvedValueOnce({ data: { status: 'success' } })
    mockedAxios.get.mockImplementation(async (url: string) => {
      if (url === 'bank-connections') return { data: links.length ? [{ id: 3, provider: 'ING', status: 'ACTIVE', links }] : [] }
      return { data: { content: [], info: { records: 0 } } }
    })
    fireEvent.click(reconnect)
    await waitFor(() => expect(mockedAxios.post).toHaveBeenCalledWith('bank-connections/3/renew', undefined, {}))
    expect(await screen.findByText('page.bank.requested')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenNthCalledWith(2, 'bank-connections/3/refresh', undefined, {})
    fireEvent.click(await screen.findByText('page.bank.disconnect'))
    const manage = within(await screen.findByRole('dialog'))
    expect(manage.getByText('page.bank.posted')).toBeInTheDocument()
    expect(manage.getByText('page.bank.separate')).toBeInTheDocument()
    expect(manage.getByText(/••5678/)).toBeInTheDocument()
    expect(mockedAxios.delete).not.toHaveBeenCalled()
    mockedAxios.delete.mockResolvedValueOnce({ data: undefined })
    links.length = 0
    fireEvent.click(manage.getByText('page.bank.disconnect'))
    expect(await screen.findByText('page.import.history')).toBeInTheDocument()
    expect(screen.queryByText('page.import.automatic')).not.toBeInTheDocument()
    expect(mockedAxios.delete).toHaveBeenCalledWith('bank-connections/3', {})
  })
})

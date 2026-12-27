import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Suspense } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import { NotificationProvider } from "../../context/notification-context";
import routes from "../../pages/upload/routes";

vi.mock('../../config/prime-locale', () => ({
  i10n: (key: string) => key === 'page.import.review.progress' ? '{current} of {total}' : key
}))

const endpoint = 'batch-importer/account-review'
const task = { jobSlug: 'march', taskId: 'mapping-1' }
const decision = {
  name: 'Corner shop',
  maskedIdentifier: '••1234',
  affectedTransactions: 2,
  tasks: [task, { jobSlug: 'april', taskId: 'mapping-2' }],
  examples: [{ date: '2026-03-05', targetAccountName: 'Checking', description: 'Lunch', amount: -12, currency: 'EUR' }]
}
const queue = (...decisions: typeof decision[]) => ({ data: { pendingDecisions: decisions.length, decisions } })

const openReview = (path = '/upload/review') => {
  const router = createMemoryRouter([routes], { initialEntries: [path] })
  render(<NotificationProvider>
    <Suspense fallback={ null }>
      <RouterProvider router={ router }/>
    </Suspense>
  </NotificationProvider>)
  return router
}

describe('Account review', () => {
  beforeAll(async () => {
    // Load the lazy route before the first assertion starts its timeout.
    await import('../../pages/upload/upload-form')
  })

  beforeEach(() => {
    mockedAxios.get.mockReset()
    mockedAxios.post.mockReset()
  })

  it('previews combined decisions, saves a selected account once and leaves the next decision pending', async () => {
    const next = { ...decision, name: 'Bakery', examples: [], tasks: [{ jobSlug: 'may', taskId: '3' }] }
    mockedAxios.get.mockResolvedValueOnce(queue(decision, next))
      .mockResolvedValueOnce({ data: { content: [{ id: 8, name: 'Shop', account: {} }] } })
      .mockResolvedValueOnce(queue(next))
      .mockResolvedValueOnce({ data: { content: [], info: {} } })
    mockedAxios.post.mockResolvedValueOnce({ data: undefined })
    const router = openReview()

    expect(await screen.findByText('1 of 2')).toBeInTheDocument()
    expect(mockedAxios.get).toHaveBeenCalledWith(endpoint, { params: { jobSlug: undefined } })
    expect(screen.getByText('••1234')).toBeInTheDocument()
    expect(screen.getByText('Checking')).toBeInTheDocument()
    expect(screen.getByText('Lunch')).toBeInTheDocument()
    expect(screen.getByTestId('money')).toHaveTextContent('12.00')
    fireEvent.change(await screen.findByRole('combobox'), { target: { value: 'Sho' } })
    expect(screen.getByText('page.import.review.save').closest('button')).toBeDisabled()
    fireEvent.click(await screen.findByText('Shop'))
    fireEvent.click(screen.getByText('page.import.review.save'))

    expect(await screen.findByText('2 of 2')).toBeInTheDocument()
    expect(screen.getByText('Bakery')).toBeInTheDocument()
    expect(await screen.findByRole('combobox')).toHaveValue('')
    expect(mockedAxios.post).toHaveBeenCalledWith(endpoint, { ...task, accountId: 8 }, {})
    fireEvent.click(screen.getByText('page.import.review.later'))
    await waitFor(() => expect(router.state.location.pathname).toBe('/upload'))
    expect(mockedAxios.post).toHaveBeenCalledTimes(1)
  })

  it('creates an account from an analyze link and refreshes only that import', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { slug: 'march', status: 'REVIEW' } })
      .mockResolvedValueOnce(queue(decision))
      .mockResolvedValueOnce({ data: [{ code: 'EUR', enabled: true }] })
      .mockResolvedValueOnce(queue())
    mockedAxios.post.mockResolvedValueOnce({ data: { id: 42, name: decision.name } })
      .mockResolvedValueOnce({ data: undefined })
    openReview('/upload/march/analyze')

    fireEvent.click(await screen.findByText('page.import.review.new'))
    expect(await screen.findByDisplayValue(decision.name)).toBeInTheDocument()
    fireEvent.click(screen.getByText('page.import.review.create'))
    expect(await screen.findByText('page.import.review.done')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenCalledWith('accounts', { name: decision.name, currency: 'EUR', type: 'creditor' }, {})
    expect(mockedAxios.post).toHaveBeenCalledWith(endpoint, { ...task, accountId: 42 }, {})
    expect(mockedAxios.get).toHaveBeenNthCalledWith(2, endpoint, { params: { jobSlug: 'march' } })
    expect(mockedAxios.get).toHaveBeenLastCalledWith(endpoint, { params: { jobSlug: 'march' } })
  })

  it('keeps form data on creation failure and reuses a created account after a failed match', async () => {
    mockedAxios.get.mockResolvedValueOnce(queue(decision))
      .mockResolvedValueOnce({ data: [{ code: 'EUR', enabled: true }] })
      .mockResolvedValueOnce(queue())
    mockedAxios.post.mockRejectedValueOnce({ response: { status: 409 } })
      .mockResolvedValueOnce({ data: { id: 9, name: 'Edited' } })
      .mockRejectedValueOnce({ response: { status: 500 } })
      .mockResolvedValueOnce({ data: undefined })
    openReview()
    fireEvent.click(await screen.findByText('page.import.review.new'))
    fireEvent.change(await screen.findByDisplayValue(decision.name), { target: { value: 'Edited' } })
    fireEvent.click(screen.getByText('page.import.review.create'))
    expect(await screen.findByText('page.import.review.createError')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Edited')).toBeInTheDocument()
    fireEvent.click(screen.getByText('page.import.review.create'))
    expect(await screen.findByText('page.import.review.saveError')).toBeInTheDocument()
    expect(await screen.findByRole('combobox')).toHaveValue('Edited')
    fireEvent.click(screen.getByText('page.import.review.save'))
    expect(await screen.findByText('page.import.review.done')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenLastCalledWith(endpoint, { ...task, accountId: 9 }, {})
    expect(mockedAxios.post).toHaveBeenCalledTimes(4)
  })

  it('refreshes a stale decision without submitting it again', async () => {
    mockedAxios.get.mockResolvedValueOnce(queue(decision))
      .mockResolvedValueOnce({ data: { content: [{ id: 8, name: 'Shop', account: {} }] } })
      .mockResolvedValueOnce(queue())
    mockedAxios.post.mockRejectedValueOnce({ response: { status: 409 } })
    openReview()
    fireEvent.change(await screen.findByRole('combobox'), { target: { value: 'Sho' } })
    fireEvent.click(await screen.findByText('Shop'))
    fireEvent.click(screen.getByText('page.import.review.save'))
    expect(await screen.findByText('page.import.review.stale')).toBeInTheDocument()
    expect(await screen.findByText('page.import.review.done')).toBeInTheDocument()
    expect(mockedAxios.post).toHaveBeenCalledTimes(1)
  })

  it('waits for a queued import before showing its decisions', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { slug: 'march', status: 'QUEUED' } })
      .mockResolvedValueOnce({ data: { slug: 'march', status: 'REVIEW' } })
      .mockResolvedValueOnce(queue(decision))
    openReview('/upload/march/analyze')
    expect(await screen.findByText(decision.name, {}, { timeout: 4000 })).toBeInTheDocument()
    expect(mockedAxios.get).toHaveBeenLastCalledWith(endpoint, { params: { jobSlug: 'march' } })
  })

  it('allows retrying a failed review request', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(queue())
    openReview()
    fireEvent.click(await screen.findByText('common.action.retry'))
    expect(await screen.findByText('page.import.review.empty')).toBeInTheDocument()
    expect(mockedAxios.post).not.toHaveBeenCalled()
  })
})

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import { NotificationProvider } from "../../context/notification-context";
import ImportJobFormView from "../../pages/upload/upload-form";
import BankSetup from "./bank-setup";

vi.mock('../../config/prime-locale', () => ({ i10n: (key: string) => key }))

const openSetup = () => render(<MemoryRouter initialEntries={ ['/upload/create'] }><NotificationProvider><BankSetup/></NotificationProvider></MemoryRouter>)

describe('Bank setup', () => {
  beforeEach(() => {
    mockedAxios.get.mockReset().mockImplementation(async (url: string) => {
      if (url === 'bank-connections/accounts') return { data: [
        { sourceId: 'current', maskedNumber: '••1234', currency: 'EUR' },
        { sourceId: 'savings', maskedNumber: '••5678', currency: 'EUR' },
        { sourceId: 'other', maskedNumber: '••6789', currency: 'USD' }
      ] }
      return { data: { content: [
        { id: 7, name: 'Checking', account: { currency: 'EUR' }, history: { lastTransaction: '2025-01-01' } },
        { id: 8, name: 'Sterling', account: { currency: 'GBP' } }
      ] } }
    })
    mockedAxios.post.mockReset().mockImplementation(async (url: string) =>
      ({ data: url === 'bank-connections' ? { id: 21 } : { status: 'success' } }))
  })

  it('offers both sources and opens the pricing step without contacting the bank', async () => {
    const router = createMemoryRouter([
      { path: '/upload/create', Component: ImportJobFormView },
      { path: '/upload', element: <div>Overview</div> }
    ], { initialEntries: ['/upload/create'] })
    render(<NotificationProvider><RouterProvider router={ router }/></NotificationProvider>)
    expect(screen.getByText('page.bank.chooseFile')).toBeInTheDocument()
    expect(screen.getByText('page.bank.daily')).toBeInTheDocument()
    fireEvent.click(screen.getByText('page.bank.pricingReview'))
    expect(await screen.findByText('page.bank.billing')).toBeInTheDocument()
    expect(screen.getByText('page.bank.pricing')).toHaveAttribute('href', 'https://open-banking.io/en')
    fireEvent.click(screen.getByText('common.action.cancel'))
    expect(await screen.findByText('Overview')).toBeInTheDocument()
    expect(mockedAxios.get).not.toHaveBeenCalled()
    expect(mockedAxios.post).not.toHaveBeenCalled()
  })

  it('explains access before upload and leaves the server untouched on cancellation', () => {
    openSetup()
    expect(screen.getByText('page.bank.access')).toBeInTheDocument()
    expect(screen.getByText('page.bank.continue')).toHaveAttribute('href', 'https://open-banking.io/en')
    expect(screen.queryByLabelText('page.bank.file')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('page.bank.ready'))
    expect(screen.getByText('page.bank.export')).toHaveAttribute('href', 'https://open-banking.io/en/developers')
    fireEvent.change(screen.getByLabelText('page.bank.file'), { target: { files: [new File(['csv'], 'data.csv')] } })
    expect(screen.getByText('page.bank.discover').closest('button')).toBeDisabled()
    fireEvent.click(screen.getByText('common.action.cancel'))
    expect(mockedAxios.post).not.toHaveBeenCalled()
    expect(mockedAxios.get).not.toHaveBeenCalled()
  })

  it('uploads the bundle to setup and links only selected accounts in the same currency', async () => {
    openSetup()
    fireEvent.click(screen.getByText('page.bank.ready'))
    const file = new File([JSON.stringify({ apiKey: 'example', encryptionKey: { privateKey: 'example' } })], 'credentials.json', { type: 'application/json' })
    fireEvent.change(screen.getByLabelText('page.bank.file'), { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('page.bank.discover').closest('button')).toBeEnabled())
    fireEvent.click(screen.getByText('page.bank.discover'))
    fireEvent.click(await screen.findByRole('checkbox', { name: /••1234/ }))
    expect(mockedAxios.post.mock.calls[0][0]).toBe('bank-connections/setup/open-banking.io')
    expect(mockedAxios.post.mock.calls[0][1].get('upload')).toBe(file)
    expect(screen.getByRole('checkbox', { name: /••6789/ })).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'ImportConfig.Json.generateAccount' })).not.toBeChecked()
    expect(screen.getByText('page.bank.saveCheck').closest('button')).toBeDisabled()
    fireEvent.click(screen.getAllByRole('combobox')[0])
    fireEvent.click(await screen.findByText('Checking'))
    expect(await screen.findByText('1/1/2025')).toBeInTheDocument()
    expect(screen.queryByText('Sterling')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('page.bank.start'), { target: { value: '2025-01-02' } })
    fireEvent.click(screen.getByRole('switch', { name: 'ImportConfig.Json.applyRules' }))
    fireEvent.click(screen.getByText('page.bank.saveCheck'))
    await waitFor(() => expect(mockedAxios.post).toHaveBeenNthCalledWith(2, 'bank-connections', {
      links: [{ sourceId: 'current', accountId: 7, startDate: '2025-01-02', applyRules: true, generateAccounts: false }]
    }, {}))
    expect(mockedAxios.post).toHaveBeenNthCalledWith(3, 'bank-connections/21/refresh', undefined, {})
  })

  it('keeps the saved connection when the initial check fails', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { id: 3 } }).mockRejectedValueOnce(new Error('Unavailable'))
    const router = createMemoryRouter([
      { path: '/upload/create', Component: BankSetup },
      { path: '/upload', element: <div>Overview</div> }
    ], { initialEntries: ['/upload/create'] })
    render(<NotificationProvider><RouterProvider router={ router }/></NotificationProvider>)
    fireEvent.click(screen.getByText('page.bank.ready'))
    fireEvent.click(screen.getByText('page.bank.existing'))
    fireEvent.click(await screen.findByRole('checkbox', { name: /••1234/ }))
    fireEvent.click(screen.getByRole('combobox'))
    fireEvent.click(await screen.findByText('Checking'))
    fireEvent.change(screen.getByLabelText('page.bank.start'), { target: { value: '2025-01-02' } })
    fireEvent.click(screen.getByText('page.bank.saveCheck'))
    expect(await screen.findByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('page.bank.savedCheckError')).toBeInTheDocument()
    expect(mockedAxios.post.mock.calls.map(([url]) => url)).toEqual(['bank-connections', 'bank-connections/3/refresh'])
  })

  it('rejects a JSON export without the private key before replacing saved credentials', async () => {
    openSetup()
    fireEvent.click(screen.getByText('page.bank.ready'))
    const file = new File(['{"apiKey":"example"}'], 'credentials.json')
    fireEvent.change(screen.getByLabelText('page.bank.file'), { target: { files: [file] } })
    expect(await screen.findByText('page.bank.invalid')).toBeInTheDocument()
    expect(screen.getByText('page.bank.discover').closest('button')).toBeDisabled()
    expect(mockedAxios.post).not.toHaveBeenCalled()
  })

  it('reports disabled banking without creating any connection', async () => {
    mockedAxios.get.mockRejectedValueOnce({ response: { status: 403 } })
    openSetup()
    fireEvent.click(screen.getByText('page.bank.ready'))
    fireEvent.click(screen.getByText('page.bank.existing'))
    expect(await screen.findByText('page.bank.disabled')).toBeInTheDocument()
    expect(mockedAxios.post).not.toHaveBeenCalled()
  })
})

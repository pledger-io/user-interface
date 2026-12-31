import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import { NotificationProvider } from "../../context/notification-context";
import ConfigureSettingsComponent from "./configure-settings.component";

vi.mock('../../config/prime-locale', () => ({ i10n: (key: string) => key }))

const csv = {
  _type: 'CSVConfiguration',
  'has-headers': true,
  'date-format': 'yyyyMMdd',
  delimiter: ';',
  'column-roles': ['transaction-date', 'amount'],
  'custom-indicator': { deposit: 'Bij', credit: 'Af' }
}

describe('Import preferences', () => {
  beforeEach(() => {
    mockedAxios.get.mockReset().mockResolvedValue({ data: { content: [{ id: 7, name: 'Checking' }] } })
    mockedAxios.post.mockReset()
  })

  it('reuses the statement preview when headers or delimiter change', async () => {
    mockedAxios.get.mockImplementation(async (url: string) => ({
      data: url === 'files/statement' ? new TextEncoder().encode('Date;Amount\n20260301;12,34\n20260302;56,78').buffer : { content: [] }
    }))
    const task = { id: 'configuration', name: 'configuration', variables: { importerConfiguration: csv } }
    render(<NotificationProvider>
      <ConfigureSettingsComponent slug='march' fileCode='statement' task={ task } onConfigured={ vi.fn() }/>
    </NotificationProvider>)
    expect(await screen.findByText('12,34')).toBeInTheDocument()
    expect(screen.getByText('Date')).toBeInTheDocument()
    expect(screen.queryByText('56,78')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'ImportConfig.Json.headers' }))
    expect(screen.getByText('ImportConfig.Json.column1')).toBeInTheDocument()
    expect(screen.queryByText('12,34')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('ImportConfig.Json.delimiter.dotComma', { selector: 'span' }))
    fireEvent.click(await screen.findByText('ImportConfig.Json.delimiter.comma'))
    expect(await screen.findByText('Date;Amount')).toBeInTheDocument()
    expect(mockedAxios.get.mock.calls.filter(call => call[0] === 'files/statement')).toHaveLength(1)
  })

  it('keeps manual mapping available if the file cannot be downloaded', async () => {
    mockedAxios.get.mockImplementation(async (url: string) => {
      if (url === 'files/missing') throw new Error()
      return { data: { content: [] } }
    })
    const task = { id: 'configuration', name: 'configuration', variables: { importerConfiguration: csv } }
    render(<NotificationProvider>
      <ConfigureSettingsComponent slug='march' fileCode='missing' task={ task } onConfigured={ vi.fn() }/>
    </NotificationProvider>)
    expect(await screen.findByText('page.csv.noSample')).toBeInTheDocument()
    fireEvent.click(screen.getByText('page.settings.import.details.add'))
    expect(screen.getByText('ImportConfig.Json.column3')).toBeInTheDocument()
  })

  it('keeps file options and submits preferences with the original CSV task', async () => {
    const onConfigured = vi.fn()
    const task = {
      id: 'configuration', name: 'configuration',
      variables: { _type: 'ProcessConfiguration', importerConfiguration: csv, accountId: 7, applyRules: true, generateAccounts: false }
    }
    mockedAxios.post.mockResolvedValueOnce({ data: undefined })
    render(<NotificationProvider>
      <ConfigureSettingsComponent slug='march' task={ task } onConfigured={ onConfigured }/>
    </NotificationProvider>)

    expect(await screen.findByText('Checking', { selector: 'span' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('page.settings.import.details.add'))
    expect(mockedAxios.post).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('switch', { name: 'ImportConfig.Json.generateAccount' }))
    fireEvent.click(screen.getByRole('switch', { name: 'ImportConfig.Json.headers' }))
    fireEvent.click(screen.getByText('common.action.next'))
    await waitFor(() => expect(onConfigured).toHaveBeenCalledOnce())
    expect(mockedAxios.post).toHaveBeenCalledWith('batch-importer/march/tasks', {
      ...task,
      variables: {
        ...task.variables,
        generateAccounts: true,
        importerConfiguration: { ...csv, 'has-headers': false, 'column-roles': [...csv['column-roles'], '_ignore'] }
      }
    }, {})
  })
})

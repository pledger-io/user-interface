import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import { NotificationProvider } from "../../context/notification-context";
import BankImportPreferences from "./bank-import-preferences";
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

  it('saves only reusable bank settings with automatic creation off by default', async () => {
    const onSaved = vi.fn()
    const config = { name: 'Household', type: 'Bank', fileCode: 'saved' }
    mockedAxios.post.mockResolvedValueOnce({ data: { fileCode: 'saved' } }).mockResolvedValueOnce({ data: config })
    render(<NotificationProvider>
      <BankImportPreferences name='Household' onSaved={ onSaved }/>
    </NotificationProvider>)

    expect(await screen.findByRole('switch', { name: 'ImportConfig.Json.generateAccount' })).not.toBeChecked()
    expect(screen.queryByText('page.import.csvSettings')).not.toBeInTheDocument()
    expect(screen.queryByText('page.settings.import.analyze.columns')).not.toBeInTheDocument()
    expect(screen.getByText('common.action.save').closest('button')).toBeDisabled()
    fireEvent.click(await screen.findByRole('combobox'))
    fireEvent.click(await screen.findByText('Checking'))
    fireEvent.click(screen.getByRole('switch', { name: 'ImportConfig.Json.applyRules' }))
    fireEvent.click(screen.getByText('common.action.save'))
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(config))
    const file = mockedAxios.post.mock.calls[0][1].get('upload')
    const reader = new FileReader()
    const content = new Promise(resolve => { reader.onload = () => resolve(JSON.parse(reader.result as string)) })
    reader.readAsText(file)
    expect(await content).toEqual({ accountId: 7, applyRules: true, generateAccounts: false })
    expect(mockedAxios.post).toHaveBeenLastCalledWith('batch-importer-config', config, {})
  })
})

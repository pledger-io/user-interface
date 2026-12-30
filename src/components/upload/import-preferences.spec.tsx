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

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockedAxios } from "../../../__mocks__/axios";
import UploadTransactionsComponent from "./upload-transactions";

vi.mock('../../config/prime-locale', () => ({ i10n: (key: string) => key }))

const open = () => render(<MemoryRouter initialEntries={ ['/upload/create'] }>
  <Routes>
    <Route path='/upload/create' element={ <UploadTransactionsComponent/> }/>
    <Route path='/upload/abc/analyze' element={ <div>Analyze</div> }/>
    <Route path='/upload' element={ <div>Overview</div> }/>
  </Routes>
</MemoryRouter>)

const choose = (file: File) => fireEvent.change(screen.getByLabelText('page.bank.csv'), { target: { files: [file] } })
const next = () => screen.getByText('page.csv.continue').closest('button')!

describe('CSV import', () => {
  beforeEach(() => {
    mockedAxios.get.mockReset().mockResolvedValue({ data: [
      { type: 'RemoteBankImportProvider', name: 'Linked' },
      { type: 'CSVImportProvider', name: 'Checking' }
    ] })
    mockedAxios.post.mockReset().mockImplementation(async (url: string) =>
      ({ data: url === 'files' ? { fileCode: 'token' } : { slug: 'abc' } }))
  })

  it('rejects invalid files and allows removing a dropped statement before canceling', async () => {
    open()
    choose(new File(['x'], 'data.json'))
    expect(screen.getByText('page.csv.invalid')).toBeInTheDocument()
    choose(new File([], 'empty.csv'))
    expect(screen.getByText('page.csv.invalid')).toBeInTheDocument()
    fireEvent.drop(screen.getByText('page.csv.drop'), { dataTransfer: { files: [new File(['data'], 'bank.CSV')] } })
    expect(screen.getByText('bank.CSV')).toBeInTheDocument()
    expect(next()).toBeDisabled()
    fireEvent.click(screen.getByLabelText('page.csv.remove'))
    expect(screen.getByLabelText('page.bank.csv')).toBeInTheDocument()
    fireEvent.click(screen.getByText('common.action.cancel'))
    expect(await screen.findByText('Overview')).toBeInTheDocument()
    expect(mockedAxios.post).not.toHaveBeenCalled()
  })

  it('excludes linked banks and reuses the upload when job creation fails', async () => {
    mockedAxios.post.mockResolvedValueOnce({ data: { fileCode: 'token' } }).mockRejectedValueOnce(new Error())
    open()
    await waitFor(() => expect(screen.getByText('page.settings.import.config.new').closest('button')).toBeEnabled())
    fireEvent.click(screen.getByText('page.csv.choose', { selector: 'span' }))
    fireEvent.click(await screen.findByText('Checking'))
    expect(screen.queryByText('Linked')).not.toBeInTheDocument()
    expect(next()).toBeDisabled()
    choose(new File(['data'], 'bank.csv'))
    expect(mockedAxios.post).not.toHaveBeenCalled()
    fireEvent.click(next())
    expect(await screen.findByText('page.csv.startError')).toBeInTheDocument()
    fireEvent.click(next())
    expect(await screen.findByText('Analyze')).toBeInTheDocument()
    expect(mockedAxios.post.mock.calls.map(call => call[0])).toEqual(['files', 'batch-importer', 'batch-importer'])
    expect(mockedAxios.post.mock.calls[2][1]).toEqual({ configuration: 'Checking', fileToken: 'token' })
  })

  it('recovers from a load error and selects a newly saved configuration', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({ data: [] })
    mockedAxios.post.mockResolvedValueOnce({ data: { fileCode: 'settings' } }).mockResolvedValueOnce({ data: { name: 'My bank' } })
    open()
    choose(new File(['data'], 'bank.csv'))
    fireEvent.click(await screen.findByText('common.action.retry'))
    await screen.findByText('page.csv.empty')
    fireEvent.click(screen.getByText('page.settings.import.config.new'))
    fireEvent.change(await screen.findByLabelText('ImportConfig.name'), { target: { value: 'My bank' } })
    fireEvent.change(screen.getByLabelText('ImportConfig.content'), { target: { files: [new File(['{}'], 'bank.json')] } })
    fireEvent.click(screen.getByText('common.action.save'))
    expect(await screen.findByText('My bank', { selector: 'span' })).toBeInTheDocument()
    expect(mockedAxios.post.mock.calls[1][1]).toEqual({ name: 'My bank', type: 'CSVImportProvider', fileCode: 'settings' })
    expect(screen.getByText('bank.csv')).toBeInTheDocument()
    expect(next()).toBeEnabled()
  })
})

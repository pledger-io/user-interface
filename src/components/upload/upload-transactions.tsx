import { Dialog } from "primereact/dialog";
import { Dropdown } from "primereact/dropdown";
import { InputText } from "primereact/inputtext";
import { Message } from "primereact/message";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";
import { AttachmentRepository } from "../../core/RestAPI";
import ImportJobRepository from "../../core/repositories/import-job.repository";
import { Button } from "../layout/button";
import ImportFile from "./import-file";

const ConfigDialog = ({ onClose, onCreated }: { onClose: () => void, onCreated: (name: string) => void }) => {
  const [name, setName] = useState('')
  const [file, setFile] = useState<File>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  const save = async () => {
    if (!file || !name.trim() || busy) return
    setBusy(true)
    setError(false)
    try {
      const { fileCode } = await AttachmentRepository.upload(file)
      const config = await ImportJobRepository.createImportConfig({ name: name.trim(), type: 'CSVImportProvider', fileCode })
      onCreated(config.name)
    } catch {
      setBusy(false)
      setError(true)
    }
  }

  return <Dialog visible header={ i10n('page.settings.import.config.new') } onHide={ onClose }
                 closable={ !busy } closeOnEscape={ !busy } className='w-[32rem] max-w-[95vw]'>
    <form className='flex flex-col gap-3' onSubmit={ event => { event.preventDefault(); save() } }>
      <p className='text-muted'>{ i10n('page.settings.import.config.explain') }</p>
      <label htmlFor='config-name'>{ i10n('ImportConfig.name') }</label>
      <InputText id='config-name' required value={ name } disabled={ busy } onChange={ event => setName(event.target.value) }/>
      <ImportFile format='json' file={ file } disabled={ busy } onChange={ setFile }/>
      { error && <Message severity='error' text={ i10n('page.csv.saveError') }/> }
      <div className='flex flex-wrap justify-end gap-2'>
        <Button type='button' text label='common.action.cancel' disabled={ busy } onClick={ onClose }/>
        <Button type='submit' icon='mdi:content-save' label='common.action.save' loading={ busy }
                disabled={ !name.trim() || !file || busy }/>
      </div>
    </form>
  </Dialog>
}

const UploadTransactionsComponent = () => {
  const navigate = useNavigate()
  const [configs, setConfigs] = useState<string[]>()
  const [loadError, setLoadError] = useState(false)
  const [adding, setAdding] = useState(false)
  const [configuration, setConfiguration] = useState('')
  const [file, setFile] = useState<File>()
  const [token, setToken] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  const loadConfigs = () => {
    setLoadError(false)
    ImportJobRepository.getImportConfigs()
      .then(items => setConfigs(items.filter(item => item.type !== 'Bank' && item.type !== 'RemoteBankImportProvider')
        .map(item => item.name)))
      .catch(() => setLoadError(true))
  }
  useEffect(loadConfigs, [])

  const start = async () => {
    if (!file || !configuration || busy) return
    setBusy(true)
    setError(false)
    try {
      const fileToken = token ?? (await AttachmentRepository.upload(file)).fileCode
      setToken(fileToken)
      const job = await ImportJobRepository.create({ configuration, fileToken })
      navigate(`/upload/${ job.slug }/analyze`)
    } catch {
      setBusy(false)
      setError(true)
    }
  }

  return <div className='max-w-3xl mx-auto flex flex-col gap-5'>
    <section className='flex flex-col gap-2'>
      <h2 className='text-lg font-medium'>{ i10n('page.csv.statement') }</h2>
      <ImportFile format='csv' file={ file } disabled={ busy } onChange={ selected => {
        setFile(selected)
        setToken(undefined)
        setError(false)
      } }/>
    </section>
    <section className='flex flex-col gap-2'>
      <h2 className='text-lg font-medium'><label htmlFor='configuration'>{ i10n('Import.config') }</label></h2>
      <p className='text-muted'>{ i10n('page.csv.mapping') }</p>
      { loadError ? <div className='flex flex-wrap gap-2'>
        <Message severity='error' text={ i10n('page.csv.loadError') }/>
        <Button type='button' text icon='mdi:refresh' label='common.action.retry' onClick={ loadConfigs }/>
      </div> : <div className='flex flex-col sm:flex-row gap-2'>
        { configs?.length === 0 ? <p className='grow self-center'>{ i10n('page.csv.empty') }</p>
          : <Dropdown inputId='configuration' className='flex-1 min-w-0' options={ configs } value={ configuration }
                      loading={ !configs } disabled={ busy || !configs } placeholder={ i10n('page.csv.choose') }
                      onChange={ event => setConfiguration(event.value) }/> }
        <Button type='button' outlined icon='mdi:plus' label='page.settings.import.config.new'
                disabled={ busy || !configs } onClick={ () => setAdding(true) }/>
      </div> }
    </section>
    { adding && <ConfigDialog onClose={ () => setAdding(false) } onCreated={ name => {
      setConfigs([...(configs ?? []), name])
      setConfiguration(name)
      setAdding(false)
    } }/> }
    { error && <Message severity='error' text={ i10n('page.csv.startError') }/> }
    <div className='flex flex-wrap justify-between gap-2 border-t pt-4'>
      <Button type='button' text label='common.action.cancel' disabled={ busy } onClick={ () => navigate('/upload') }/>
      <Button type='button' icon='mdi:arrow-right' iconPos='right' label='page.csv.continue'
              disabled={ !file || !configuration || busy } loading={ busy } onClick={ start }/>
    </div>
  </div>
}

export default UploadTransactionsComponent

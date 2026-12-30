import { Message } from "primereact/message";
import { useRef, useState } from "react";
import { i10n } from "../../config/prime-locale";
import { Button } from "../layout/button";

type CredentialsProps = {
  busy: boolean,
  replacing?: boolean,
  onContinue: (file?: File) => void,
  onCancel: () => void
}

const BankCredentials = ({ busy, replacing, onContinue, onCancel }: CredentialsProps) => {
  const [file, setFile] = useState<File>()
  const [invalid, setInvalid] = useState(false)
  const [reading, setReading] = useState(false)
  const reader = useRef<FileReader | null>(null)
  const insecure = window.isSecureContext === false

  // Setup replaces the saved bundle immediately. Reject unrelated JSON before sending it.
  const select = (selected?: File) => {
    reader.current?.abort()
    setFile(undefined)
    setInvalid(false)
    setReading(false)
    if (!selected) return
    if (!selected.name.toLowerCase().endsWith('.json') || !selected.size) {
      setInvalid(true)
      return
    }

    const input = new FileReader()
    reader.current = input
    setReading(true)
    input.onload = () => {
      try {
        const bundle = JSON.parse(String(input.result))
        const valid = [bundle?.apiKey, bundle?.encryptionKey?.privateKey]
          .every(value => typeof value === 'string' && value.trim())
        if (valid) setFile(selected)
        else setInvalid(true)
      } catch {
        setInvalid(true)
      }
    }
    input.onerror = () => setInvalid(true)
    input.onloadend = () => {
      if (reader.current === input) {
        reader.current = null
        setReading(false)
      }
    }
    input.readAsText(selected)
  }

  return <div className='flex flex-col gap-4'>
    <h2 className='text-lg font-medium'>open-banking.io</h2>
    <ol className='list-decimal pl-6 space-y-3'>
      <li>{ i10n('page.bank.authorize') }</li>
      <li><a className='underline' target='_blank' rel='noreferrer' href='https://open-banking.io/en/developers'>
        { i10n('page.bank.export') }</a> { i10n('page.bank.bundle') }</li>
      <li>
        <label className='flex flex-col gap-2'>
          <strong>{ i10n('page.bank.file') }</strong>
          <input type='file' accept='.json,application/json' className='p-inputtext w-full' disabled={ busy || insecure }
                 onChange={ event => select(event.target.files?.[0]) }/>
        </label>
      </li>
    </ol>
    { invalid && <Message severity='error' text={ i10n('page.bank.invalid') }/> }
    <Message severity='warn' text={ i10n(insecure ? 'page.bank.https' : 'page.bank.config') }/>
    <div className='flex flex-wrap justify-end gap-2'>
      <Button type='button' text icon='mdi:cancel' label='common.action.cancel' disabled={ busy } onClick={ onCancel }/>
      { !replacing && !file && !reading && <Button type='button' outlined icon='mdi:bank' label='page.bank.existing'
                                       disabled={ busy } onClick={ () => onContinue() }/> }
      <Button type='button' icon='mdi:upload' label={ replacing ? 'page.bank.replace' : 'page.bank.discover' }
              disabled={ !file || invalid || reading || insecure } loading={ busy } onClick={ () => onContinue(file) }/>
    </div>
  </div>
}

export default BankCredentials

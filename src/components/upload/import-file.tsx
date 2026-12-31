import { Icon } from "@iconify-icon/react";
import { Message } from "primereact/message";
import { useId, useState } from "react";
import { i10n } from "../../config/prime-locale";
import { Button } from "../layout/button";

type ImportFileProps = {
  format: 'csv' | 'json',
  file?: File,
  disabled: boolean,
  onChange: (file?: File) => void
}

const ImportFile = ({ format, file, disabled, onChange }: ImportFileProps) => {
  const id = useId()
  const [dragging, setDragging] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const select = (files: FileList | null) => {
    if (disabled || !files?.length) return
    const selected = files[0]
    const valid = files.length === 1 && selected.size > 0 && selected.name.toLowerCase().endsWith('.' + format)
    setInvalid(!valid)
    onChange(valid ? selected : undefined)
  }

  return <div className='flex flex-col gap-2'>
    { file ? <div className='flex items-center gap-3 border rounded-md p-4' aria-live='polite'>
      <Icon icon='mdi:file-check-outline' width='2rem' className='text-primary shrink-0'/>
      <div className='min-w-0 grow'>
        <div className='font-medium break-all'>{ file.name }</div>
        <small className='text-muted'>{ format.toUpperCase() } · { Math.ceil(file.size / 1024) } KB</small>
      </div>
      <Button type='button' text icon='mdi:close' aria-label={ i10n('page.csv.remove') }
              disabled={ disabled } onClick={ () => onChange(undefined) }/>
    </div> : <label className={ `relative flex flex-col items-center text-center gap-2 p-6 border-2 border-dashed
        rounded-md focus-within:ring-2 focus-within:ring-primary hover:border-primary
        ${ dragging ? 'border-primary bg-primary/10' : '' }` }
        onDragOver={ event => { event.preventDefault(); setDragging(!disabled) } }
        onDragLeave={ () => setDragging(false) }
        onDrop={ event => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files) } }>
      <Icon icon='mdi:cloud-upload-outline' width='2.5rem' className='text-primary'/>
      <span className='font-medium'>{ i10n(format === 'csv' ? 'page.csv.drop' : 'page.csv.json') }</span>
      <span className='text-primary underline'>{ i10n('page.bank.chooseFile') }</span>
      <input type='file' className='absolute inset-0 w-full h-full opacity-0 cursor-pointer'
             aria-label={ i10n(format === 'csv' ? 'page.bank.csv' : 'ImportConfig.content') }
             accept={ format === 'csv' ? '.csv,text/csv' : '.json,application/json' }
             aria-invalid={ invalid } aria-describedby={ invalid ? id : undefined } disabled={ disabled }
             onChange={ event => { select(event.target.files); event.target.value = '' } }/>
    </label> }
    { invalid && <Message id={ id } severity='error' text={ i10n('page.csv.invalid').replace('{format}', format.toUpperCase()) }/> }
  </div>
}

export default ImportFile

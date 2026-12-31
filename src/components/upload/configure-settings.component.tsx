import { Dropdown } from "primereact/dropdown";
import { use, useMemo, useState } from "react";
import { i10n } from "../../config/prime-locale";
import { useNotification } from "../../context/notification-context";
import ImportJobRepository from "../../core/repositories/import-job.repository";
import { ImportJobTask, ImportPreferences } from "../../types/types";
import { Form, Input, SubmitButton } from "../form";
import { FormContext } from "../form/Form";
import { splitRecord, useCsvPreview } from "./csv-preview";
import { useInputField } from "../form/input/InputGroup";
import { Button } from "../layout/button";
import ImportPreferenceFields, { importPreferences, PreferenceFields } from "./import-preferences";

type CSVConfiguration = {
  'has-headers': boolean,
  'date-format': string,
  delimiter: string,
  'column-roles': string[],
  'custom-indicator'?: {
    deposit: string,
    credit: string
  }
}

type ImportConfiguration = Partial<ImportPreferences> & {
  importerConfiguration: CSVConfiguration
}

type ColumnMappingProps = {
  id: string,
  title: string,
  fileCode?: string,
  value: string[]
}

const ColumnMappingComponent = ({ fileCode, ...props }: ColumnMappingProps) => {
  const records = useCsvPreview(fileCode)
  const { fields } = use(FormContext)
  const delimiter = fields.delimiter?.value
  const headers = fields['has-headers']?.value
  const [first, second] = useMemo(() => [
    splitRecord(records?.[0], delimiter), splitRecord(records?.[1], delimiter)
  ], [records, delimiter])
  const sample = headers ? second : first
  const [field, _, onChange] = useInputField({ field: props })

  const updateColumns = (value: string[]) => onChange({ currentTarget: { value } })
  const onAddColumn = () => updateColumns([...field.value, '_ignore'])
  const onDelete = (index: number) => updateColumns(field.value.filter((_: string, i: number) => i !== index))
  const onColumnChanges = (index: number, value: string) => {
    const updatedValue = [...field.value]
    updatedValue[index] = value
    updateColumns(updatedValue)
  }

  if (!field) return null
  const roles: string[] = field.value
  const mapped = roles.filter(role => role !== '_ignore').length
  return <section className='border rounded-md p-4 min-w-0'>
    <div className='flex flex-wrap items-center justify-between gap-2 mb-3'>
      <h3 className='text-lg font-medium'>{ i10n(props.title) }</h3>
      <span className='text-muted'>{ i10n('page.csv.mapped').replace('{count}', String(mapped)).replace('{total}', String(roles.length)) }</span>
    </div>
    { records && !sample.length && <p role='status' className='text-muted mb-2'>{ i10n('page.csv.noSample') }</p> }
    <div className='hidden md:grid grid-cols-[1fr_1.2fr_1.6fr_3rem] gap-3 p-2 bg-(--surface-b) rounded font-medium'>
      <span>{ i10n('page.csv.column') }</span>
      <span>{ i10n('page.csv.sample') }</span>
      <span>{ i10n('page.csv.field') }</span>
    </div>
    { roles.map((mapping, index) => {
      const column = (headers && first[index]) || i10n('ImportConfig.Json.column') + (index + 1)
      const id = `${ props.id }-${ index }`
      return <div key={ id } className='grid grid-cols-[1fr_auto] md:grid-cols-[1fr_1.2fr_1.6fr_3rem] items-center gap-3 p-2 border-b'>
        <label className='font-medium truncate' title={ column } htmlFor={ id }>{ column }</label>
        <span className='truncate max-md:max-w-40 text-muted' title={ sample[index] }>{ sample[index] || '—' }</span>
        <Dropdown inputId={ id } className='min-w-0' aria-label={ column }
              options={ [
                { label: i10n('ImportConfig.Json.Mapping.IGNORE'), value: '_ignore' },
                { label: i10n('ImportConfig.Json.Mapping.DATE'), value: 'transaction-date' },
                { label: i10n('ImportConfig.Json.Mapping.BOOK_DATE'), value: 'booking-date' },
                { label: i10n('ImportConfig.Json.Mapping.INTEREST_DATE'), value: 'interest-date' },
                { label: i10n('ImportConfig.Json.Mapping.OPPOSING_NAME'), value: 'opposing-name' },
                { label: i10n('ImportConfig.Json.Mapping.OPPOSING_IBAN'), value: 'opposing-iban' },
                { label: i10n('ImportConfig.Json.Mapping.ACCOUNT_IBAN'), value: 'account-iban' },
                { label: i10n('ImportConfig.Json.Mapping.AMOUNT'), value: 'amount' },
                { label: i10n('ImportConfig.Json.Mapping.CUSTOM_INDICATOR'), value: 'custom-indicator' },
                { label: i10n('ImportConfig.Json.Mapping.DESCRIPTION'), value: 'description' }
              ] }
              onChange={ event => onColumnChanges(index, event.value) } value={ mapping }/>
        <Button type='button' icon='mdi:delete' aria-label={ `${ i10n('common.action.delete') } ${ column }` }
                text onClick={ () => onDelete(index) } severity='danger'/>
      </div>
    }) }
    <Button type='button' text className='mt-2' label='page.settings.import.details.add'
            onClick={ onAddColumn } icon='mdi:plus'/>
  </section>
}

type SettingsProps = {
  slug: string,
  fileCode?: string,
  task: ImportJobTask,
  onConfigured: () => void
}

const ConfigureSettingsComponent = ({ slug, fileCode, task, onConfigured }: SettingsProps) => {
  const [saving, setSaving] = useState(false)
  const { warning } = useNotification()

  const configuration = task.variables as ImportConfiguration
  const csv = configuration.importerConfiguration

  const onSubmit = (entity: PreferenceFields & CSVConfiguration) => {
    const preferences = importPreferences(entity)
    if (saving || !preferences) return

    const updatedConfiguration = {
      ...task,
      variables: {
        ...configuration,
        ...preferences,
        importerConfiguration: {
          ...csv,
          'has-headers': !!entity['has-headers'],
          'date-format': entity['date-format'],
          delimiter: entity.delimiter,
          'column-roles': entity['column-roles']
        }
      }
    }

    setSaving(true)
    ImportJobRepository.completeTask(slug, updatedConfiguration)
      .then(onConfigured)
      .catch(() => {
        setSaving(false)
        warning('page.user.profile.import.error')
      })
  }

  return <div className='max-w-[55rem] mx-auto'>
    <Form entity='ImportConfig' onSubmit={ onSubmit }>
      <fieldset className='flex flex-col gap-4 min-w-0 mb-5' disabled={ saving }>
        <legend className='text-lg font-medium'>{ i10n('page.import.csvSettings') }</legend>
        <div className='grid md:grid-cols-3 gap-4 items-end'>
          <Input.Text title='ImportConfig.Json.dateFormat' type='text'
                      id='date-format' value={ csv['date-format'] }/>
          <Input.Select id='delimiter'
                        title='ImportConfig.Json.delimiter'
                        options={ [
                          { label: 'ImportConfig.Json.delimiter.comma', value: ',' },
                          { label: 'ImportConfig.Json.delimiter.dotComma', value: ';' }
                        ] }
                        value={ csv.delimiter }/>
          <div className='flex gap-2 items-center py-2'>
            <Input.Toggle id='has-headers' className='shrink-0' label={ i10n('ImportConfig.Json.headers') } value={ csv['has-headers'] }/>
            <label htmlFor='has-headers'>{ i10n('ImportConfig.Json.headers') }</label>
          </div>
        </div>

        <ColumnMappingComponent id='column-roles' fileCode={ fileCode }
                                title='page.settings.import.analyze.columns' value={ csv['column-roles'] }/>
      </fieldset>

      <ImportPreferenceFields preferences={ configuration }/>

      <div className='flex justify-end border-t mt-5 pt-4'>
        <SubmitButton loading={ saving } disabled={ saving } label='common.action.next' icon='mdi:arrow-right' iconPos='right'/>
      </div>
    </Form>
  </div>
}

export default ConfigureSettingsComponent

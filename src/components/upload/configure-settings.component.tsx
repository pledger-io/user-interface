import { Dropdown } from "primereact/dropdown";
import { useState } from "react";
import { i10n } from "../../config/prime-locale";
import { useNotification } from "../../context/notification-context";
import ImportJobRepository from "../../core/repositories/import-job.repository";
import { ImportJobTask, ImportPreferences } from "../../types/types";
import { Form, Input, SubmitButton } from "../form";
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
  className?: string,
  value: string[]
}

const ColumnMappingComponent = (props: ColumnMappingProps) => {
  const [field, _, onChange] = useInputField({ field: props })

  const updateColumns = (value: string[]) => onChange({ currentTarget: { value } })
  const onAddColumn = () => updateColumns([...field.value, '_ignore'])
  const onDelete = (index: number) => updateColumns(field.value.filter((_: string, i: number) => i !== index))
  const onColumnChanges = (index: number, value: string) => {
    const updatedValue = [...field.value]
    updatedValue[index] = value
    updateColumns(updatedValue)
  }

  if (!field) return <></>
  return <>
    <div className={ `flex flex-col gap-2 mt-2 ${ props.className || '' }` }>
      <label htmlFor={ props.id } className='font-bold'>{ i10n(props.title) }</label>
      <div className='grid gap-3 md:grid-cols-2'>
        {/* eslint-disable-next-line @eslint-react/no-array-index-key */ }
        { field.value.map((mapping: string, index: number) => <div key={ index } className='flex flex-wrap items-center gap-1'>
          <span className='w-full'>{ i10n('ImportConfig.Json.column') }{ index + 1 }</span>
          <Dropdown id={ `${ props.id }-${ index }` }
                    className='flex-1 min-w-0'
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
                    onChange={ (event) => onColumnChanges(index, event.value) }
                    value={ mapping }/>
          <Button type='button' icon='mdi:delete' aria-label={ i10n('common.action.delete') }
                  text
                  onClick={ () => onDelete(index) }
                  severity='danger'/>
        </div>)}
      </div>
      <div className='flex gap-2 justify-center'>
        <Button type='button' label='page.settings.import.details.add'
                severity='secondary'
                onClick={ onAddColumn }
                icon={ 'mdi:plus-box' }/>
      </div>
    </div>
  </>
}

type SettingsProps = {
  slug: string,
  task: ImportJobTask,
  onConfigured: () => void
}

const ConfigureSettingsComponent = ({ slug, task, onConfigured }: SettingsProps) => {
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
      <fieldset className='flex flex-col gap-4 mb-5' disabled={ saving }>
        <legend className='text-lg font-medium'>{ i10n('page.import.csvSettings') }</legend>
        <div className='grid md:grid-cols-2 gap-4'>
          <Input.Text title='ImportConfig.Json.dateFormat' type='text'
                      id='date-format' value={ csv['date-format'] }/>
          <Input.Select id='delimiter'
                        title='ImportConfig.Json.delimiter'
                        options={ [
                          { label: 'ImportConfig.Json.delimiter.comma', value: ',' },
                          { label: 'ImportConfig.Json.delimiter.dotComma', value: ';' }
                        ] }
                        value={ csv.delimiter }/>
        </div>

        <div className='flex gap-2 items-center'>
          <Input.Toggle id='has-headers' label={ i10n('ImportConfig.Json.headers') } value={ csv['has-headers'] }/>
          { i10n('ImportConfig.Json.headers') }
        </div>

        <ColumnMappingComponent id='column-roles' className='border rounded-md p-4'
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

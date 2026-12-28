import { useState } from "react";
import { useNotification } from "../../context/notification-context";
import ImportJobRepository from "../../core/repositories/import-job.repository";
import { BatchConfig, ImportPreferences } from "../../types/types";
import { Form, SubmitButton } from "../form";
import ImportPreferenceFields, { importPreferences, PreferenceFields } from "./import-preferences";

type BankPreferencesProps = {
  name: string,
  preferences?: Partial<ImportPreferences>,
  onSaved: (configuration: BatchConfig) => void
}

const BankImportPreferences = ({ name, preferences, onSaved }: BankPreferencesProps) => {
  const [saving, setSaving] = useState(false)
  const { warning } = useNotification()

  const onSubmit = (fields: PreferenceFields) => {
    const settings = importPreferences(fields)
    if (saving || !settings) return

    setSaving(true)
    ImportJobRepository.saveBankPreferences(name, settings)
      .then(onSaved)
      .catch(() => warning('page.user.profile.import.error'))
      .finally(() => setSaving(false))
  }

  return <Form entity='ImportConfig' onSubmit={ onSubmit }>
    <ImportPreferenceFields preferences={ preferences }/>
    <div className='flex justify-end mt-4'>
      <SubmitButton label='common.action.save' icon='mdi:content-save' disabled={ saving } loading={ saving }/>
    </div>
  </Form>
}

export default BankImportPreferences

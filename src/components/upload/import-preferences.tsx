import { useMemo } from "react";
import { i10n } from "../../config/prime-locale";
import { ImportPreferences } from "../../types/types";
import { Entity, Input } from "../form";

export type PreferenceFields = {
  account?: { id: number },
  applyRules: boolean,
  generateAccounts: boolean
}

export const importPreferences = ({ account, applyRules, generateAccounts }: PreferenceFields): ImportPreferences | undefined => {
  if (!account?.id) return

  return {
    accountId: account.id,
    applyRules: !!applyRules,
    generateAccounts: !!generateAccounts
  }
}

export const PreferenceSwitches = ({ preferences }: { preferences?: Partial<ImportPreferences> }) => <>
  <div className='flex gap-2 items-center'>
    <Input.Toggle id='applyRules' label={ i10n('ImportConfig.Json.applyRules') } value={ preferences?.applyRules ?? false }/>
    { i10n('ImportConfig.Json.applyRules') }
  </div>
  <div className='flex gap-2 items-center'>
    <Input.Toggle id='generateAccounts' label={ i10n('ImportConfig.Json.generateAccount') } value={ preferences?.generateAccounts ?? false }/>
    { i10n('ImportConfig.Json.generateAccount') }
  </div>
  <small className='text-muted'>{ i10n('page.import.preferences.review') }</small>
</>

const ImportPreferenceFields = ({ preferences }: { preferences?: Partial<ImportPreferences> }) => {
  const accountId = preferences?.accountId
  const account = useMemo(() => accountId ? { id: accountId } : undefined, [accountId])

  return <fieldset className='min-w-0 border rounded-md p-4'>
    <legend className='text-lg font-medium'>{ i10n('page.import.preferences') }</legend>
    <div className='grid md:grid-cols-2 gap-5'>
      <Entity.ManagedAccount id='account' title='ImportConfig.Json.account' value={ account } required className='min-w-0'/>
      <div className='flex flex-col gap-3 md:border-l md:pl-5'>
        <PreferenceSwitches preferences={ preferences }/>
      </div>
    </div>
  </fieldset>
}

export default ImportPreferenceFields

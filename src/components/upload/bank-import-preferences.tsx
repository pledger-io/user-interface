import { Checkbox } from "primereact/checkbox";
import { Dropdown } from "primereact/dropdown";
import { useState } from "react";
import { i10n } from "../../config/prime-locale";
import { BankAccountChoice, BankSelection } from "../../core/repositories/bank-connection.repository";
import { Account } from "../../types/types";
import DateComponent from "../format/date.component";
import { Form, SubmitButton } from "../form";
import { Button } from "../layout/button";
import { PreferenceFields, PreferenceSwitches } from "./import-preferences";

type BankPreferencesProps = {
  choices: BankAccountChoice[],
  accounts: Account[],
  saving: boolean,
  onSave: (links: BankSelection[]) => void,
  onCancel: () => void
}

const BankImportPreferences = ({ choices, accounts, saving, onSave, onCancel }: BankPreferencesProps) => {
  const [targets, setTargets] = useState(new Map<string, number | undefined>())
  const [startDate, setStartDate] = useState('')
  const now = new Date()
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  const valid = targets.size > 0 && [...targets.values()].every(Boolean) && startDate && startDate <= today

  const select = (sourceId: string, selected: boolean, accountId?: number) => {
    const next = new Map(targets)
    if (selected) next.set(sourceId, accountId)
    else next.delete(sourceId)
    setTargets(next)
  }

  const onSubmit = ({ applyRules, generateAccounts }: PreferenceFields) => {
    if (!valid || saving) return
    onSave(Array.from(targets, ([sourceId, accountId]) => ({
      sourceId, accountId: Number(accountId), startDate, applyRules: !!applyRules, generateAccounts: !!generateAccounts
    })))
  }

  const selected = choices.filter(choice => targets.has(choice.sourceId))

  return <Form entity='ImportConfig' onSubmit={ onSubmit }>
    <fieldset className='flex flex-col gap-4 min-w-0' disabled={ saving }>
      <div>
        <div className='flex justify-between items-center'>
          <h2 className='text-lg font-medium'>open-banking.io</h2>
          <span className='flex items-center gap-2 text-xs bg-emerald-50 text-emerald-800 px-2 py-1 rounded'>
            <i className='pi pi-check-circle'/>{ i10n('page.bank.connected') }
          </span>
        </div>
        <p className='text-muted mt-1'>{ i10n('page.bank.selection') }</p>
      </div>
      <table className='w-full text-left'>
        <thead className='bg-slate-50 text-slate-600'>
          <tr>
            <th className='p-3 font-medium'>{ i10n('page.bank.include') }</th>
            <th className='p-3 font-medium'>{ i10n('page.bank.account') }</th>
            <th className='p-3 font-medium'>{ i10n('page.bank.currency') }</th>
          </tr>
        </thead>
        <tbody>
          { choices.map(({ sourceId, maskedNumber, currency }, index) => {
            const available = accounts.some(account => account.account.currency === currency)
            return <tr key={ sourceId } className='border-b'>
              <td className='p-3'>
                <Checkbox inputId={ `source-${ index }` } checked={ targets.has(sourceId) } disabled={ !available || saving }
                          onChange={ event => select(sourceId, !!event.checked) }/>
              </td>
              <td className='p-3'>
                <label htmlFor={ `source-${ index }` }>{ maskedNumber }<span className='sr-only'> · { currency }</span></label>
                { !available && <small className='block text-muted'>{ i10n('page.bank.noTarget') }</small> }
              </td>
              <td className='p-3'>{ currency }</td>
            </tr>
          }) }
        </tbody>
      </table>
      <section className='p-4 border rounded-md flex flex-col gap-3'>
        <h3 className='font-medium text-lg'>{ i10n('page.import.preferences') }</h3>
        { selected.map(({ sourceId, maskedNumber, currency }, index) =>
          <div className='flex flex-col gap-1' key={ sourceId }>
            <label htmlFor={ `target-${ index }` }>{ i10n('page.import.target') } · { maskedNumber } · { currency }</label>
            <Dropdown inputId={ `target-${ index }` } placeholder={ i10n('page.import.target') }
                      disabled={ saving } value={ targets.get(sourceId) }
                      options={ accounts.filter(account => account.account.currency === currency) }
                      optionLabel='name' optionValue='id' onChange={ event => select(sourceId, true, event.value) }/>
          </div>) }
        <PreferenceSwitches/>
      </section>
      <div className='grid sm:grid-cols-2 gap-4'>
        <label className='flex gap-1 flex-col'>
          { i10n('page.bank.start') }
          <input type='date' className='p-inputtext' required max={ today } value={ startDate }
                 onChange={ event => setStartDate(event.target.value) }/>
        </label>
        <div>
          { accounts.filter(account => [...targets.values()].includes(Number(account.id))).map(account =>
            <div key={ account.id } className='flex flex-col gap-1'>
              { i10n('page.bank.last').replace('{account}', account.name) }
              <span className='text-muted'>{ account.history?.lastTransaction
                ? <DateComponent date={ account.history.lastTransaction + 'T00:00:00' }/> : '—' }</span>
            </div>) }
        </div>
      </div>
    </fieldset>
    <div className='flex justify-between gap-2 mt-5 border-t pt-4'>
      <Button type='button' label='common.action.cancel' text disabled={ saving } onClick={ onCancel }/>
      <SubmitButton title={ i10n('page.bank.scopeCheck') } label='page.bank.saveCheck' icon='mdi:content-save' disabled={ saving || !valid } loading={ saving }/>
    </div>
  </Form>
}

export default BankImportPreferences

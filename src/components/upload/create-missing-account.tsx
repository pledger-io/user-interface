import { AxiosError } from "axios";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Message } from "primereact/message";
import { ProgressBar } from "primereact/progressbar";
import { RadioButton } from "primereact/radiobutton";
import { useState } from "react";
import { useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";
import { useNotification } from "../../context/notification-context";
import AccountRepository from "../../core/repositories/account-repository";
import ImportJobRepository from "../../core/repositories/import-job.repository";
import { Account, MappingDecision, MappingExample } from "../../types/types";
import { Entity, Form, Input, SubmitButton } from "../form";
import DateComponent from "../format/date.component";
import MoneyComponent from "../format/money.component";
import { Button } from "../layout/button";

type ReviewProps = {
  decision: MappingDecision,
  current: number,
  total: number,
  onRefresh: () => void
}

type AccountChoice = {
  account?: Account,
  name?: string,
  currency?: string,
  type?: string
}

const TransactionPreview = ({ decision }: { decision: MappingDecision }) => {
  const count = decision.affectedTransactions

  return <div className='my-6'>
    <div className='flex justify-between items-center gap-2 mb-3'>
      <div>
        <div className='font-bold text-lg'>{ decision.name }</div>
        <div className='text-muted'>{ decision.maskedIdentifier }</div>
      </div>
      { count != null && <span className='text-muted'>
        { i10n(count === 1 ? 'page.import.review.single' : 'page.import.review.multiple').replace('{count}', String(count)) }
      </span> }
    </div>
    { decision.examples.length > 0 &&
      <DataTable value={ decision.examples } size='small' tableStyle={ { minWidth: '34rem' } }>
        <Column header={ i10n('Transaction.date') }
                body={ (row: MappingExample) => <DateComponent date={ row.date + 'T00:00:00' }/> }/>
        <Column header={ i10n('page.import.review.account') } field='targetAccountName'/>
        <Column header={ i10n('Transaction.description') } field='description'/>
        <Column header={ i10n('Transaction.amount') } align='right'
                body={ (row: MappingExample) => <MoneyComponent money={ row.amount } currency={ row.currency }/> }/>
      </DataTable> }
  </div>
}

const CreateMissingAccount = ({ decision, current, total, onRefresh }: ReviewProps) => {
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState<Account>()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const { warning } = useNotification()
  const navigate = useNavigate()

  const changeMode = (create: boolean) => {
    setError(undefined)
    setCreating(create)
  }

  const onSubmit = async ({ account, name, currency, type }: AccountChoice) => {
    if (saving) return
    if (creating ? !name?.trim() || !currency || !type : !account?.id) return

    setSaving(true)
    setError(undefined)
    if (creating) {
      try {
        account = await AccountRepository.create({ name: name?.trim(), currency, type })
      } catch {
        setError('page.import.review.createError')
        setSaving(false)
        return
      }
    }

    if (!account?.id) {
      setError('page.import.review.createError')
      setSaving(false)
      return
    }

    try {
      await ImportJobRepository.resolve(decision.tasks[0], Number(account.id))
      onRefresh()
    } catch (e) {
      const error = e as AxiosError
      if ((error.response?.status ?? error.status) === 409) {
        warning('page.import.review.stale')
        onRefresh()
      } else {
        // Keep the new account selected so retrying the match cannot create a duplicate.
        if (creating) {
          setCreated(account)
          setCreating(false)
        }
        setError('page.import.review.saveError')
        setSaving(false)
      }
    }
  }

  return <div className='max-w-220 mx-auto'>
    <div className='flex items-center justify-between gap-2 mb-3'>
      <h2 className='font-bold text-xl'>{ i10n('page.import.review.question') }</h2>
      <span className='rounded-full bg-blue-50 text-blue-800 px-3 py-1 whitespace-nowrap' aria-live='polite'>
        { i10n('page.import.review.progress').replace('{current}', String(current)).replace('{total}', String(total)) }
      </span>
    </div>
    <ProgressBar value={ 100 * current / total } showValue={ false } style={ { height: '5px' } }/>
    <TransactionPreview decision={ decision }/>

    <Form key={ creating ? 'create' : 'lookup' } entity='page.import.review' onSubmit={ onSubmit }>
      <fieldset disabled={ saving } className='flex flex-col gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <RadioButton inputId='existing' name='choice' checked={ !creating } onChange={ () => changeMode(false) }/>
            <label htmlFor='existing' className='font-bold'>{ i10n('page.import.review.existing') }</label>
          </div>
          { !creating && <Entity.Account id='account' type={ ['debtor', 'creditor', 'mortgage', 'loan', 'default', 'savings', 'joined', 'joined_savings'] } inputOnly
                                         placeholder='page.import.review.search' value={ created }
                                         validators={ [{ label: 'required', validate: (value: Account) => !!value?.id }] }/> }
        </div>

        <div>
          <div className='flex items-center gap-2'>
            <RadioButton inputId='new' name='choice' checked={ creating } onChange={ () => changeMode(true) }/>
            <label htmlFor='new' className='font-bold'>{ i10n('page.import.review.new') }</label>
          </div>
          { creating && <div className='grid md:grid-cols-2 gap-x-4'>
            <Input.Text id='name' title='Account.name' type='text' value={ decision.name } required
                        validators={ [{ label: 'required', validate: (name: string) => !name || !!name.trim() }] }/>
            <Entity.Currency id='currency' title='Account.currency' required
                             value={ decision.examples[0]?.currency || sessionStorage.getItem('currency') }/>
            <Input.Select id='type' title='Account.type' required value='creditor'
                          options={ [
                            { label: 'page.import.review.creditor', value: 'creditor' },
                            { label: 'page.import.review.debtor', value: 'debtor' }
                          ] }/>
            <small className='text-muted self-end py-2'>{ i10n('page.import.review.hint') }</small>
          </div> }
        </div>

        <Message severity='info' text={ i10n('page.import.review.remember') }/>
        { error && <Message severity='error' text={ i10n(error) }/> }

        <div className='flex flex-wrap justify-between gap-2 border-t pt-4'>
          <Button type='button' text label='page.import.review.later' onClick={ () => navigate('/upload') }/>
          <SubmitButton label={ creating ? 'page.import.review.create' : 'page.import.review.save' }
                        icon='mdi:arrow-right' iconPos='right' loading={ saving } disabled={ saving }/>
        </div>
      </fieldset>
    </Form>
  </div>
}

export default CreateMissingAccount

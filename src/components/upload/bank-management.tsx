import { Dialog } from "primereact/dialog";
import { Message } from "primereact/message";
import { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";
import BankConnectionRepository from "../../core/repositories/bank-connection.repository";
import { AccountRef } from "../../types/types";
import DateComponent from "../format/date.component";
import DateTimeComponent from "../format/date-time.component";
import { Button } from "../layout/button";
import BankCredentials from "./bank-credentials";
import { useBankCheck } from "./use-bank-check";
import { Source } from "./use-bank-sources";

type ManagementProps = {
  source: Source,
  accounts: AccountRef[],
  onRefresh: () => void
}

const BankManagement = ({ source, accounts, onRefresh }: ManagementProps) => {
  const navigate = useNavigate()
  const [action, setAction] = useState<'disconnect' | 'replace'>()
  const [saving, setSaving] = useState(false)
  const { checkConnection, checking } = useBankCheck()
  const busy = saving || checking
  const [failed, setFailed] = useState(false)
  const { connection, link, completed, review, pending } = source
  const { id, links, provider, expiresAt, status } = connection
  const collecting = links.some(item => item.collecting)
  const expired = status === 'EXPIRED'
  const name = (accountId: number) => accounts.find(account => Number(account.id) === accountId)?.name ?? `#${ accountId }`
  const close = () => {
    setFailed(false)
    setAction(undefined)
  }

  const submit = async (file?: File) => {
    if (busy) return
    setSaving(true)
    setFailed(false)
    try {
      if (action === 'disconnect') {
        await BankConnectionRepository.disconnect(id)
        navigate('/upload', { replace: true })
        return
      }
      if (file) {
        await BankConnectionRepository.setup(file)
        await BankConnectionRepository.rotate(id)
      } else {
        await BankConnectionRepository.renew(id)
        if (expired) await checkConnection(id, 'page.bank.renewedCheckError')
      }
      close()
      onRefresh()
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const error = failed && <Message severity='error' text={ i10n('page.bank.actionError') }/>
  return <div className='max-w-3xl mx-auto flex flex-col gap-4'>
    <div>
      <div className='flex flex-wrap gap-2 justify-between items-center'>
        <h2 className='text-lg font-medium'>{ provider } · { name(link.accountId) }</h2>
        <span className={ `rounded px-2 py-1 text-xs ${ expired
          ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-800' }` }>
          { i10n(expired ? 'page.bank.required' : 'page.bank.connected') }
        </span>
      </div>
      <p className='text-muted mt-1'>{ link.maskedNumber } · { link.currency } / { i10n('page.import.automatic') }</p>
    </div>
    { !action && error }
    { expired && <div className='flex flex-wrap gap-3 justify-between items-center rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900'>
      <div>
        <strong>{ i10n('page.bank.expired') }</strong>
        <a className='block underline' href='https://open-banking.io/en' target='_blank' rel='noreferrer'>
          { i10n('page.bank.renewHelp') }
        </a>
      </div>
      <Button label='page.bank.reconnect' loading={ busy } onClick={ () => submit() }/>
    </div> }
    <dl className='grid sm:grid-cols-3 border-b'>
      <div>
        <dt className='bg-slate-50 p-3 border-b'>{ i10n('page.import.lastCheck') }</dt>
        <dd className='p-3'>{ link.checkedAt ? <DateTimeComponent date={ link.checkedAt }/> : '—' }</dd>
      </div>
      <div>
        <dt className='bg-slate-50 p-3 border-b'>{ i10n('page.import.lastCompleted') }</dt>
        <dd className='p-3'>{ completed ? <DateComponent date={ completed + 'T00:00:00' }/> : '—' }</dd>
      </div>
      <div>
        <dt className='bg-slate-50 p-3 border-b'>{ i10n('page.bank.collected') }</dt>
        <dd className='p-3'>{ i10n('page.import.waitingCount').replace('{count}', String(link.backlog)) }</dd>
      </div>
    </dl>
    { !expired && <div className='flex gap-3 items-center flex-wrap'>
      <Button outlined label='page.bank.check' icon='mdi:refresh' loading={ checking }
              disabled={ busy || collecting } onClick={ () => checkConnection(id).then(onRefresh) }/>
      <small className='text-muted'>{ i10n('page.bank.scopeCheck') }</small>
      <small className='text-muted'>{ collecting ? i10n('page.bank.collecting')
        : link.retryAt ? <>{ i10n('page.bank.retry') } <DateTimeComponent date={ link.retryAt }/></>
          : link.nextCheck ? <>{ i10n('page.bank.next') } <DateTimeComponent date={ link.nextCheck }/></>
            : null }</small>
      <Button text label='page.bank.refresh' disabled={ busy } onClick={ onRefresh }/>
    </div> }
    { review && <div className='border rounded-md p-4 flex flex-wrap items-center justify-between gap-3'>
      <div>
        <strong>{ i10n(pending === 1 ? 'page.import.oneAccount' : 'page.import.accounts')
          .replace('{count}', String(pending ?? 0)) }</strong>
        <p className='text-muted mt-1'>{ link.backlog
          ? i10n('page.bank.finish').replace('{count}', String(link.backlog)) : i10n('page.import.awaitingReview') }</p>
      </div>
      <NavLink className='p-button p-button-outlined' to={ `/upload/${ review }/analyze` }>
        { i10n('page.import.review.title') }
      </NavLink>
    </div> }
    <details>
      <summary className='cursor-pointer font-medium'>{ i10n('page.import.preferences') }</summary>
      <div className='mt-2 flex flex-col gap-2'>
        { expiresAt && <p>{ i10n('page.bank.expires') } <DateTimeComponent date={ expiresAt }/></p> }
        <p>{ i10n('page.bank.start') } · { link.startDate }</p>
        <label><input type='checkbox' checked={ link.applyRules } disabled/> { i10n('ImportConfig.Json.applyRules') }</label>
        <label><input type='checkbox' checked={ link.generateAccounts } disabled/> { i10n('ImportConfig.Json.generateAccount') }</label>
      </div>
    </details>
    <div className='border-t pt-4 flex flex-wrap gap-2 items-center'>
      { !expired && <Button text label='page.bank.disconnect' disabled={ busy } onClick={ () => setAction('disconnect') }/> }
      <Button className='ml-auto' icon='mdi:key' label='page.bank.replace' outlined disabled={ busy }
              onClick={ () => setAction('replace') }/>
      { !expired && <Button icon='mdi:refresh' label='page.bank.renew' disabled={ checking } loading={ saving } onClick={ () => submit() }/> }
    </div>
    { action && <Dialog visible header={ action === 'disconnect'
      ? i10n('page.bank.stop').replace('{provider}', provider) : i10n('page.bank.replace') }
                        className='w-[32rem] max-w-[95vw]' closable={ !busy } closeOnEscape={ !busy } onHide={ close }>
      <div className='flex flex-col gap-4'>
        { error }
        { action === 'replace' ? <BankCredentials replacing busy={ busy } onCancel={ close } onContinue={ submit }/> : <>
          <p>{ i10n('page.bank.stopChecks') }</p>
          <ul className='space-y-1'>
            { links.map(item => <li key={ item.id }>
              <strong>{ name(item.accountId) } · { item.maskedNumber }</strong>
              { ' · ' }{ i10n('page.import.waitingCount').replace('{count}', String(item.backlog)) }
            </li>) }
          </ul>
          <p>{ i10n('page.bank.posted') }</p>
          <div className='border rounded-md border-amber-300 bg-amber-50 text-amber-900 p-4'>
            { i10n('page.bank.separate') } <a className='underline' href='https://open-banking.io/en'
                                                target='_blank' rel='noreferrer'>open-banking.io</a>
          </div>
          <div className='flex gap-2 justify-between border-t pt-4'>
            <Button text label='common.action.cancel' disabled={ busy } onClick={ close }/>
            <Button severity='danger' label='page.bank.disconnect' loading={ busy } onClick={ () => submit() }/>
          </div>
        </> }
      </div>
    </Dialog> }
  </div>
}

export default BankManagement

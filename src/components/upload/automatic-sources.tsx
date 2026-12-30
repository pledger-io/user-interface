import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Message } from "primereact/message";
import { NavLink } from "react-router";
import { i10n } from "../../config/prime-locale";
import DateComponent from "../format/date.component";
import DateTimeComponent from "../format/date-time.component";
import { Button } from "../layout/button";
import { useBankCheck } from "./use-bank-check";
import { Source, useBankSources } from "./use-bank-sources";

const waiting = ({ link, review, status }: Source) => {
  if (review) {
    return <div className='text-dark-warning'>
      { link.backlog > 0
        ? i10n('page.import.behindReview').replace('{count}', String(link.backlog))
        : i10n('page.import.awaitingReview') }
      <NavLink className='block underline' to={ `/upload/${ review }/analyze` }>{ i10n('page.import.review') }</NavLink>
    </div>
  }
  if (link.backlog > 0) return i10n('page.import.waitingCount').replace('{count}', String(link.backlog))
  if (status && status !== 'COMPLETED') return i10n(`page.import.status.${ status }`)
  return i10n('page.bank.noQueue')
}

const lastCheck = ({ connection, link }: Source) => <div className='flex flex-col'>
  { link.checkedAt ? <DateTimeComponent date={ link.checkedAt }/> : '—' }
  { connection.status === 'EXPIRED' ? <small className='text-dark-warning'>{ i10n('page.bank.expired') }</small>
    : link.collecting ? <small>{ i10n('page.bank.collecting') }</small>
      : link.retryAt ? <small>{ i10n('page.bank.retry') } <DateTimeComponent date={ link.retryAt }/></small>
        : link.nextCheck && <small>{ i10n('page.bank.next') } <DateTimeComponent date={ link.nextCheck }/></small> }
  { link.gapFrom && <small className='text-dark-warning'>{ i10n('page.bank.gap') } { link.gapFrom } – { link.gapUntil }</small> }
</div>

const AutomaticSources = ({ revision, onRefresh }: { revision: number, onRefresh: () => void }) => {
  const { sources, accounts, failed, loading } = useBankSources(revision)
  const { checking, pending, processStaged, checkConnection } = useBankCheck()
  const active = sources.filter(source => source.connection.status === 'ACTIVE')
  if (!sources.length && !failed) return null

  return <section className='mb-6'>
    { failed && <div className='flex items-center gap-2'>
      <Message severity='warn' text={ i10n('page.bank.loadError') }/>
      <Button label='common.action.retry' icon='mdi:refresh' onClick={ onRefresh }/>
    </div> }
    { !!sources.length && <>
      <div className='flex justify-between items-center flex-wrap gap-2 mb-2'>
        <h2 className='text-lg font-medium'>{ i10n('page.import.automatic') }</h2>
        <div className='flex gap-2 flex-wrap'>
          <Button label='page.bank.refresh' icon='mdi:refresh' text disabled={ checking } onClick={ onRefresh }/>
          { !!active.length && <Button label='page.bank.importQueued' icon='mdi:tray-arrow-down' outlined
                                      loading={ pending === 'staged' } disabled={ loading || checking }
                                      onClick={ () => processStaged().then(onRefresh) }/> }
        </div>
      </div>
      <DataTable value={ sources } size='small' tableStyle={ { minWidth: '46rem' } }>
        <Column header={ i10n('page.import.review.account') }
                body={ ({ connection, link }: Source) => <div>
                  <strong>{ accounts.find(account => Number(account.id) === link.accountId)?.name ?? `#${ link.accountId }` }</strong>
                  <small className='block'>{ connection.provider } · { link.maskedNumber } · { link.currency }</small>
                </div> }/>
        <Column header={ i10n('page.import.lastCheck') } body={ lastCheck }/>
        <Column header={ i10n('page.import.lastCompleted') }
                body={ ({ completed }: Source) => completed ? <DateComponent date={ completed + 'T00:00:00' }/> : '—' }/>
        <Column header={ i10n('page.import.waiting') } body={ waiting }/>
        <Column align='right' body={ ({ connection, link }: Source) =>
          <div className='flex justify-end flex-wrap gap-1'>
            { connection.status === 'ACTIVE' &&
              <Button label='page.bank.check' title={ i10n('page.bank.scopeCheck') } size='small' outlined
                      loading={ pending === connection.id }
                      disabled={ loading || checking || connection.links.some(item => item.collecting) }
                      onClick={ () => checkConnection(connection.id).then(onRefresh) }/> }
            <NavLink className='p-button p-button-text p-button-sm' to={ `/upload/bank/${ link.id }/manage` }>
              { i10n(connection.status === 'EXPIRED' ? 'page.bank.reconnect' : 'page.bank.manage') }
            </NavLink>
          </div> }/>
      </DataTable>
    </> }
  </section>
}

export default AutomaticSources

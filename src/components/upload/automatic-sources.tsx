import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { i10n } from "../../config/prime-locale";
import { AutomaticImportSource } from "../../types/types";
import DateTimeComponent from "../format/date-time.component";

const waiting = ({ awaitingReview, backlog }: AutomaticImportSource) => {
  if (awaitingReview) {
    return <span className='text-dark-warning'>
      { backlog > 0
        ? i10n('page.import.behindReview').replace('{count}', String(backlog))
        : i10n('page.import.awaitingReview') }
    </span>
  }
  return backlog > 0 ? i10n('page.import.waitingCount').replace('{count}', String(backlog)) : i10n('page.import.current')
}

const AutomaticSources = ({ sources }: { sources?: AutomaticImportSource[] }) => {
  if (!sources?.length) return null

  return <section className='mt-6'>
    <h2 className='text-lg font-medium mb-3'>{ i10n('page.import.automatic') }</h2>
    <DataTable value={ sources } size='small' tableStyle={ { minWidth: '42rem' } }>
      <Column header={ i10n('page.import.review.account') }
              body={ (source: AutomaticImportSource) => `${ source.name } · ${ source.accountName }` }/>
      <Column header={ i10n('page.import.lastCheck') }
              body={ (source: AutomaticImportSource) => source.lastCheck ? <DateTimeComponent date={ source.lastCheck }/> : '—' }/>
      <Column header={ i10n('page.import.lastCompleted') }
              body={ (source: AutomaticImportSource) => source.lastCompletedImport ? <DateTimeComponent date={ source.lastCompletedImport }/> : '—' }/>
      <Column header={ i10n('page.import.waiting') } body={ waiting }/>
    </DataTable>
  </section>
}

export default AutomaticSources

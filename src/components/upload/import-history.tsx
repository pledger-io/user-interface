import { Icon } from "@iconify-icon/react";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";
import { Tag } from "primereact/tag";
import { useEffect, useState } from "react";
import { NavLink } from "react-router";
import { i10n } from "../../config/prime-locale";
import AccountRepository from "../../core/repositories/account-repository";
import { statusOf } from "../../core/repositories/import-job.repository";
import { AccountRef, ImportJob } from "../../types/types";
import DateComponent from "../format/date.component";
import { Button } from "../layout/button";

const statusLabel = (job: ImportJob) => {
  const status = statusOf(job)
  const count = job.pendingDecisions
  const label = status === 'REVIEW' && count
    ? i10n(count === 1 ? 'page.import.oneAccount' : 'page.import.accounts').replace('{count}', String(count))
    : i10n(`page.import.status.${ status }`)

  switch (status) {
    case 'REVIEW': return <Tag severity='warning' value={ label }/>
    case 'COMPLETED': return <Tag severity='success' icon='pi pi-check-circle' value={ label }/>
    case 'FAILED': return <Tag severity='danger' value={ label }/>
    default: return <Tag severity='info' value={ label }/>
  }
}

const action = (job: ImportJob) => {
  const status = statusOf(job)
  if (status === 'COMPLETED') {
    return <NavLink to={ `/upload/${ job.slug }/result` } className='p-button p-button-text p-button-sm'>
      { i10n('page.import.results') }
    </NavLink>
  }
  if (status === 'REVIEW' || status === 'SETUP') {
    return <NavLink to={ `/upload/${ job.slug }/analyze` } className='p-button p-button-text p-button-sm gap-2'>
      <Icon icon='mdi:arrow-right-circle-outline'/>
      { i10n(status === 'REVIEW' ? 'page.import.review' : 'page.import.configure') }
    </NavLink>
  }
}

type HistoryProps = {
  jobs?: ImportJob[],
  onDelete: (slug: string) => void
}

const ImportHistory = ({ jobs, onDelete }: HistoryProps) => {
  const [accounts, setAccounts] = useState<AccountRef[]>([])
  const hasTarget = jobs?.some(job => job.targetAccountId != null)

  useEffect(() => {
    if (!hasTarget) return
    AccountRepository.own()
      .then(setAccounts)
      .catch(() => setAccounts([]))
  }, [hasTarget])

  const rows = jobs?.map(job => ({
    ...job,
    target: job.targetAccountId == null ? '—' :
      accounts.find(account => Number(account.id) === job.targetAccountId)?.name ?? `#${ job.targetAccountId }`
  }))

  return <DataTable value={ rows } loading={ !jobs } size='small' tableStyle={ { minWidth: '44rem' } }
                    emptyMessage={ i10n('common.overview.noresults') }>
    <Column header={ i10n('Transaction.date') }
            body={ (job: ImportJob) => <DateComponent date={ job.created + 'T00:00:00' }/> }/>
    <Column header={ i10n('page.import.target') } field='target'/>
    <Column header={ i10n('page.import.source') }
            body={ (job: ImportJob) => <span title={ job.config?.name }>{ job.source === 'RemoteBankImportProvider'
              ? `open-banking.io · ${ job.config.name }` : job.source || job.config?.name || job.slug }</span> }/>
    <Column header={ i10n('page.import.status') } body={ statusLabel }/>
    <Column align='right' body={ action }/>
    <Column bodyClassName='w-[2rem]'
            body={ (job: ImportJob) => <Button icon='mdi:delete' text severity='danger'
                                              aria-label={ i10n('common.action.delete') }
                                              tooltip={ i10n('common.action.delete') }
                                              tooltipOptions={ { position: 'bottom' } }
                                              onClick={ () => onDelete(job.slug) }/> }/>
  </DataTable>
}

export default ImportHistory

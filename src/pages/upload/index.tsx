import { Icon } from "@iconify-icon/react";
import { Card } from "primereact/card";
import { ConfirmDialog, confirmDialog } from "primereact/confirmdialog";
import { useSessionStorage } from "primereact/hooks";
import { Message } from "primereact/message";
import { Paginator } from "primereact/paginator";
import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import BreadCrumbItem from "../../components/breadcrumb/breadcrumb-item.component";
import BreadCrumbs from "../../components/breadcrumb/breadcrumb.component";
import { Button } from "../../components/layout/button";
import AutomaticSources from "../../components/upload/automatic-sources";
import ImportHistory from "../../components/upload/import-history";
import { i10n } from "../../config/prime-locale";
import { useImportReview } from "../../context/import-review-context";
import { useNotification } from "../../context/notification-context";
import ImportJobRepository, { ImportJobPage, statusOf } from "../../core/repositories/import-job.repository";
import useQueryParam from "../../hooks/query-param.hook";
import { AvailableSetting } from "../../types/types";

const ReviewBanner = () => {
  const { summary, failed, refresh } = useImportReview()
  if (failed) return <div className='flex items-center gap-2 mb-4'>
    <Message severity='error' text={ i10n('page.import.review.loadError') }/>
    <Button label='common.action.retry' icon='mdi:refresh' onClick={ refresh }/>
  </div>
  if (!summary?.pendingDecisions) return null

  const { pendingDecisions, affectedTransactions } = summary
  return <div className='flex flex-wrap gap-3 items-center p-3 grow border rounded-md bg-amber-50 border-amber-300 text-amber-900'>
    <Icon icon='mdi:alert-circle-outline' width='1.3em'/>
    <div className='grow'>
      <strong>{ i10n(pendingDecisions === 1 ? 'page.import.oneAccount' : 'page.import.accounts')
        .replace('{count}', String(pendingDecisions)) }</strong>
      { affectedTransactions != null && <> · { i10n(affectedTransactions === 1 ? 'page.import.review.single' : 'page.import.review.multiple')
        .replace('{count}', String(affectedTransactions)) }</> }
    </div>
    <NavLink to='/upload/review' className='p-button p-button-sm'>{ i10n('page.import.review.all') }</NavLink>
  </div>
}

const BatchOverview = () => {
  const [history, setHistory] = useState<ImportJobPage>()
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const [page] = useQueryParam({ key: 'page', initialValue: '1' })
  const navigate = useNavigate()
  const [numberOfResults] = useSessionStorage(20, AvailableSetting.RecordSetPageSize)
  const { refresh } = useImportReview()
  const { warning } = useNotification()
  const offset = (parseInt(page) - 1) * numberOfResults

  useEffect(() => {
    let current = true
    let timer: ReturnType<typeof setTimeout>
    setFailed(false)
    ImportJobRepository.list(offset, numberOfResults)
      .then(result => {
        if (!current) return
        setHistory(result)
        if (result.content.some(job => statusOf(job) === 'IMPORTING' || statusOf(job) === 'QUEUED')) {
          timer = setTimeout(() => {
            setRevision(value => value + 1)
            refresh()
          }, 5000)
        }
      })
      .catch(() => {
        if (current) setFailed(true)
      })
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [offset, numberOfResults, revision, refresh])

  const onDeleteClick = (slug: string) => {
    confirmDialog({
      message: i10n('page.import.delete.confirm'),
      header: i10n('common.action.delete'),
      defaultFocus: 'reject',
      acceptClassName: 'p-button-danger',
      accept: () => {
        ImportJobRepository.delete(slug)
          .then(() => {
            refresh()
            if (history?.content.length === 1 && offset > 0) navigate('?page=' + (parseInt(page) - 1))
            else setRevision(value => value + 1)
          })
          .catch(() => warning('page.import.deleteError'))
      }
    })
  }

  const header = () => <div className='px-2 py-2 border-b text-center font-bold'>
    { i10n('page.title.import.overview') }
  </div>

  return <>
    <BreadCrumbs>
      <BreadCrumbItem label='page.nav.transactions'/>
      <BreadCrumbItem label='page.title.import.overview'/>
    </BreadCrumbs>

    <ConfirmDialog className='max-w-100'/>

    <Card header={ header } className='my-4 mx-2'>
      <div className='flex flex-wrap gap-2 items-center justify-end mb-4'>
        <ReviewBanner/>
        <NavLink to='/upload/create' className='p-button p-button-success p-button-sm gap-1 items-center'>
          <Icon icon='mdi:plus'/> { i10n('page.nav.settings.import') }
        </NavLink>
      </div>

      <AutomaticSources revision={ revision } onRefresh={ () => {
        setRevision(value => value + 1)
        refresh()
      } }/>
      <h2 className='text-lg font-medium mb-3'>{ i10n('page.import.history') }</h2>
      { failed ? <div className='flex items-center gap-2'>
        <Message severity='error' text={ i10n('page.import.historyError') }/>
        <Button label='common.action.retry' icon='mdi:refresh' onClick={ () => setRevision(value => value + 1) }/>
      </div> : <>
        <ImportHistory jobs={ history?.content } onDelete={ onDeleteClick }/>
        { !!history?.info.records && history.info.records > numberOfResults &&
          <Paginator totalRecords={ history.info.records } rows={ numberOfResults } first={ offset }
                     onPageChange={ event => navigate('?page=' + (event.page + 1)) }/> }
      </> }
    </Card>
  </>
}

export default BatchOverview

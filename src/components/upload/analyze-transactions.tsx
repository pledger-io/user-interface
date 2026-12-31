import { AxiosError } from "axios";
import { Message } from "primereact/message";
import { useEffect, useState } from "react";
import { useNavigate, useRevalidator } from "react-router";
import { i10n } from "../../config/prime-locale";
import { useImportReview } from "../../context/import-review-context";
import { useNotification } from "../../context/notification-context";
import ImportJobRepository, { statusOf } from "../../core/repositories/import-job.repository";
import { AccountReview, ImportJob, ImportJobTask } from "../../types/types";
import { Button } from "../layout/button";
import Loading from "../layout/loading.component";
import ConfigureSettingsComponent from "./configure-settings.component";
import CreateMissingAccount from "./create-missing-account";

const ReviewQueue = ({ slug }: { slug?: string }) => {
  const { update, refresh: refreshSummary } = useImportReview()
  const [review, setReview] = useState<AccountReview>()
  const [total, setTotal] = useState(0)
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)
  const navigate = useNavigate()

  const refresh = () => {
    setFailed(false)
    setReview(undefined)
    setRevision(current => current + 1)
  }

  useEffect(() => {
    let active = true
    ImportJobRepository.review(slug)
      .then(queue => {
        if (!active) return
        if (!slug) update(queue)
        else if (revision > 0) refreshSummary()
        setReview(queue)
        setTotal(current => Math.max(current, queue.pendingDecisions))
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => { active = false }
  }, [slug, revision, update, refreshSummary])

  if (!review && !failed) return <Loading/>
  const decision = review?.decisions[0]
  if (!decision || !review) {
    return <div className='flex flex-col items-center gap-4 py-6'>
      <Message severity={ failed ? 'error' : 'success' }
               text={ i10n(failed ? 'page.import.review.loadError' : total ? 'page.import.review.done' : 'page.import.review.empty') }/>
      <div className='flex gap-2'>
        <Button text label='page.title.import.overview' onClick={ () => navigate('/upload') }/>
        { failed && <Button label='common.action.retry' icon='mdi:refresh' onClick={ refresh }/> }
      </div>
    </div>
  }

  return <CreateMissingAccount decision={ decision }
                               current={ total - review.pendingDecisions + 1 }
                               total={ total }
                               onRefresh={ refresh }/>
}

const AnalyzeTransactions = ({ importJob }: { importJob?: ImportJob }) => {
  const [task, setTask] = useState<ImportJobTask>()
  const [failed, setFailed] = useState(false)
  const { revalidate } = useRevalidator()
  const { warning } = useNotification()
  const navigate = useNavigate()

  useEffect(() => {
    if (!importJob || importJob.status === 'REVIEW' || importJob.status === 'FAILED') return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    const poll = () => { timer = setTimeout(() => revalidate(), 1500) }

    if (statusOf(importJob) === 'QUEUED' || statusOf(importJob) === 'IMPORTING') {
      poll()
    } else {
      ImportJobRepository.tasks(importJob.slug)
        .then(tasks => {
          if (!active) return
          if (tasks.length) setTask(tasks[0])
          else poll()
        })
        .catch((error: AxiosError) => {
          if (!active) return
          const status = error.response?.status ?? error.status
          if (status === 400) poll()
          else if (status === 410) navigate(`/upload/${ importJob.slug }/result`, { replace: true })
          else {
            warning('page.user.profile.import.error')
            setFailed(true)
          }
        })
    }

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [importJob])

  if (!importJob || importJob.status === 'REVIEW' || task?.name === 'account-mapping') {
    return <ReviewQueue slug={ importJob?.slug }/>
  }

  if (failed || importJob.status === 'FAILED') {
    return <div className='flex items-center justify-center gap-3'>
      <Message severity='error' text={ i10n('page.user.profile.import.error') }/>
      <Button label='common.action.retry' icon='mdi:refresh' onClick={ () => {
        setFailed(false)
        revalidate()
      } }/>
    </div>
  }

  if (task?.name !== 'configuration') return <Loading/>

  return <>
    <div className='flex border-b text-muted mb-5'>
      <span className='py-3 px-5'>{ i10n('page.nav.settings.import.start') }</span>
      <span className='py-3 px-5 border-b-blue-300 border-b'>{ i10n('page.settings.import.analyze.settings') }</span>
    </div>
    <ConfigureSettingsComponent task={ task } slug={ importJob.slug } fileCode={ importJob.fileCode } onConfigured={ () => {
      setTask(undefined)
      revalidate()
    } }/>
  </>
}

export default AnalyzeTransactions

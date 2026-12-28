import { createContext, PropsWithChildren, use, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import ImportJobRepository from "../core/repositories/import-job.repository";
import { AccountReview } from "../types/types";

type ReviewSummary = Pick<AccountReview, 'pendingDecisions' | 'affectedTransactions'>

type ImportReviewContextType = {
  summary?: ReviewSummary,
  failed: boolean,
  refresh: () => void,
  update: (review: ReviewSummary) => void
}

const ImportReviewContext = createContext<ImportReviewContextType>({
  failed: false,
  refresh: () => {},
  update: () => {}
})

export const useImportReview = () => use(ImportReviewContext)

export const ImportReviewProvider = ({ active, children }: PropsWithChildren<{ active: boolean }>) => {
  const { pathname } = useLocation()
  const [summary, setSummary] = useState<ReviewSummary>()
  const [failed, setFailed] = useState(false)
  const [revision, setRevision] = useState(0)

  const refresh = useCallback(() => setRevision(current => current + 1), [])
  const update = useCallback(({ pendingDecisions, affectedTransactions }: ReviewSummary) => {
    setSummary({ pendingDecisions, affectedTransactions })
    setFailed(false)
  }, [])

  useEffect(() => {
    // Review all already loads the combined queue and publishes its totals.
    if (!active || pathname === '/upload/review') return
    let current = true
    ImportJobRepository.review()
      .then(review => {
        if (current) update(review)
      })
      .catch(() => {
        if (!current) return
        setSummary(undefined)
        setFailed(true)
      })
    return () => { current = false }
  }, [active, pathname, revision, update])

  const value = useMemo(() => ({ summary, failed, refresh, update }), [summary, failed, refresh, update])
  return <ImportReviewContext value={ value }>{ children }</ImportReviewContext>
}

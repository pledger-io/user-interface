import { useEffect, useState } from "react";
import AccountRepository from "../../core/repositories/account-repository";
import BankConnectionRepository, { BankConnection, BankLink } from "../../core/repositories/bank-connection.repository";
import ImportJobRepository, { statusOf } from "../../core/repositories/import-job.repository";
import { AccountRef, ImportJob } from "../../types/types";

export type Source = {
  connection: BankConnection,
  link: BankLink,
  review?: string,
  pending?: number,
  completed?: string,
  status?: ImportJob['status']
}

// The bank importer names configurations after the masked number.
// Only associate jobs with an unambiguous link.
const loadProgress = async (sources: Source[], signal: AbortSignal) => {
  let offset = 0
  while (!signal.aborted) {
    const { content, info } = await ImportJobRepository.list(offset, 100)
    for (const job of content) {
      if (job.source !== 'RemoteBankImportProvider') continue
      const matches = sources.filter(({ link }) => link.maskedNumber === job.config.name &&
        (job.targetAccountId == null || job.targetAccountId === link.accountId))
      if (matches.length !== 1) continue
      const [source] = matches
      source.status ??= statusOf(job)
      if (job.status === 'REVIEW') {
        source.review = job.slug
        source.pending = job.pendingDecisions
      }
      if (job.status === 'COMPLETED') source.completed ??= job.finished
    }
    offset += content.length
    if (!content.length || offset >= info.records || sources.every(source => source.completed)) break
  }
  return sources
}

export const useBankSources = (revision: number) => {
  const [accounts, setAccounts] = useState<AccountRef[]>([])
  const [sources, setSources] = useState<Source[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setFailed(false)
    BankConnectionRepository.list()
      .then(async connections => {
        if (signal.aborted) return
        const rows = connections.filter(connection => ['ACTIVE', 'EXPIRED'].includes(connection.status))
          .flatMap(connection => connection.links.map(link => ({ connection, link })))
        if (!rows.length) {
          setSources([])
          return
        }
        try {
          const [own, progress] = await Promise.all([AccountRepository.own(), loadProgress(rows, signal)])
          if (!signal.aborted) {
            setAccounts(own)
            setSources(progress)
          }
        } catch {
          if (!signal.aborted) {
            setSources(rows.map(({ connection, link }) => ({ connection, link })))
            setFailed(true)
          }
        }
      })
      .catch(error => {
        if (signal.aborted) return
        if ([403, 404].includes(error.response?.status)) setSources([])
        else setFailed(true)
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [revision])

  return { accounts, sources, failed, loading }
}

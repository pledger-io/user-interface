import { useState } from "react";
import { useNotification } from "../../context/notification-context";
import BankConnectionRepository from "../../core/repositories/bank-connection.repository";

export const useBankCheck = () => {
  const [pending, setPending] = useState<number | 'staged'>()
  const { success, warning } = useNotification()

  const run = async (target: number | 'staged', failureMessage: string) => {
    if (pending !== undefined) return
    setPending(target)
    try {
      const result = target === 'staged'
        ? await BankConnectionRepository.processStaged()
        : await BankConnectionRepository.refreshConnection(target)
      if (result.status === 'success') success(target === 'staged' ? 'page.bank.importRequested' : 'page.bank.requested')
      else warning(failureMessage)
    } catch {
      warning(failureMessage)
    } finally {
      setPending(undefined)
    }
  }

  return {
    pending,
    checking: pending !== undefined,
    processStaged: () => run('staged', 'page.bank.importError'),
    checkConnection: (id: number, failureMessage = 'page.bank.checkError') => run(id, failureMessage)
  }
}

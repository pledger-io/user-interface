import { Message } from "primereact/message";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { i10n } from "../../config/prime-locale";
import AccountRepository from "../../core/repositories/account-repository";
import BankConnectionRepository, { BankAccountChoice, BankSelection } from "../../core/repositories/bank-connection.repository";
import { Account } from "../../types/types";
import BankConsent from "./bank-consent";
import BankCredentials from "./bank-credentials";
import BankImportPreferences from "./bank-import-preferences";
import { useBankCheck } from "./use-bank-check";

const BankSetup = ({ onChoosing }: { onChoosing?: (value: boolean) => void }) => {
  const [accepted, setAccepted] = useState(false)
  const navigate = useNavigate()
  const { checkConnection } = useBankCheck()
  const [choices, setChoices] = useState<BankAccountChoice[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => () => onChoosing?.(false), [onChoosing])

  const discover = async (file?: File) => {
    if (busy) return
    setBusy(true)
    setError(undefined)
    try {
      if (file) await BankConnectionRepository.setup(file)
      const [available, own] = await Promise.all([BankConnectionRepository.discover(), AccountRepository.own()])
      setAccounts(own)
      setChoices(available)
      onChoosing?.(available.length > 0)
      if (!available.length) setError('page.bank.empty')
    } catch (e: any) {
      setError(e.response?.status === 403 ? 'page.bank.disabled' : 'page.bank.discoveryError')
    } finally {
      setBusy(false)
    }
  }

  const save = async (links: BankSelection[]) => {
    if (busy) return
    setBusy(true)
    setError(undefined)
    try {
      const connection = await BankConnectionRepository.create(links)
      await checkConnection(connection.id, 'page.bank.savedCheckError')
      navigate('/upload')
    } catch (e: any) {
      setError(e.response?.status === 409 ? 'page.bank.conflict' : 'page.bank.saveError')
    } finally {
      setBusy(false)
    }
  }

  return <div className='flex flex-col gap-4 max-w-3xl mx-auto'>
    { error && <Message severity='error' text={ i10n(error) }/> }
    { !accepted ? <BankConsent onContinue={ () => setAccepted(true) }/> : choices.length
      ? <BankImportPreferences accounts={ accounts } choices={ choices } saving={ busy }
                               onSave={ save } onCancel={ () => navigate('/upload') }/>
      : <BankCredentials busy={ busy } onContinue={ discover } onCancel={ () => navigate('/upload') }/> }
  </div>
}

export default BankSetup

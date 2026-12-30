import { ImportPreferences } from "../../types/types";
import RestAPI from "./rest-api";

export type BankAccountChoice = {
  sourceId: string,
  maskedNumber: string,
  currency: string
}

export type BankSelection = ImportPreferences & {
  sourceId: string,
  startDate: string
}

export type BankLink = Omit<BankAccountChoice, 'sourceId'> & Omit<BankSelection, 'sourceId'> & {
  id: number,
  backlog: number,
  checkedAt?: string,
  retryAt?: string,
  nextCheck?: string,
  collecting?: boolean,
  gapFrom?: string,
  gapUntil?: string
}

export type BankConnection = {
  id: number,
  provider: string,
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'DISCONNECTING',
  expiresAt?: string,
  links: BankLink[]
}

const BankConnectionRepository = (api => ({
  list: () => api.get<BankConnection[]>('bank-connections'),
  refreshConnection: (id: number) => api.post<undefined, { status: string }>(`bank-connections/${ id }/refresh`, undefined),
  processStaged: () => api.post<undefined, { status: string }>('bank-connections/refresh', undefined),
  setup: (file: File) => {
    const data = new FormData()
    data.append('upload', file)
    return api.post<FormData, void>('bank-connections/setup/open-banking.io', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  discover: () => api.get<BankAccountChoice[]>('bank-connections/accounts'),
  create: (links: BankSelection[]) => api.post<{ links: BankSelection[] }, BankConnection>('bank-connections', { links }),
  renew: (id: number) => api.post<undefined, BankConnection>(`bank-connections/${ id }/renew`, undefined),
  rotate: (id: number) => api.post<undefined, BankConnection>(`bank-connections/${ id }/rotate`, undefined),
  disconnect: (id: number) => api.delete(`bank-connections/${ id }`)
}))(RestAPI)

export default BankConnectionRepository

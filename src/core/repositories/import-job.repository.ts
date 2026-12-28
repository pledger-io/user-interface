import { AttachmentRepository } from "../RestAPI";
import RestAPI from "./rest-api";
import { AccountReview, AutomaticImportSource, BatchConfig, ImportJob, ImportJobTask, ImportPreferences, MappingReference, PagedResponse, Transaction } from "../../types/types";

export type ImportJobPage = PagedResponse<ImportJob> & { automaticSources?: AutomaticImportSource[] }
type TransactionPage = PagedResponse<Transaction>

const ImportJobRepository = (api => {
  const createImportConfig = (config: Pick<BatchConfig, 'name' | 'type' | 'fileCode'>) =>
    api.post<typeof config, BatchConfig>('batch-importer-config', config)

  return {
    create: (importJob: any) => api.post<any, ImportJob>('batch-importer', importJob),
    get: (slug: string) => api.get<ImportJob>(`batch-importer/${ slug }`),
    list: (offset: number, numberOfResults: number) => api.get<ImportJobPage>('batch-importer', {
      params: {
        offset, numberOfResults
      }
    }),
    review: (jobSlug?: string) => api.get<AccountReview>('batch-importer/account-review', {
      params: { jobSlug }
    }),
    resolve: ({ jobSlug, taskId }: MappingReference, accountId: number) =>
      api.post<MappingReference & { accountId: number }, void>('batch-importer/account-review', { jobSlug, taskId, accountId }),
    tasks: (slug: string) => api.get<ImportJobTask[]>(`batch-importer/${slug}/tasks`),
    completeTask: (slug: string, task: ImportJobTask) => api.post(`batch-importer/${slug}/tasks`, task),
    delete: (slug: string) => api.delete(`batch-importer/${ slug }`),
    transactions: (batchId: number, page: number) => api.get<TransactionPage>('transactions', {
      params: {
        offset: (page - 1) * (sessionStorage.getItem('RecordSetPageSize') ? parseInt(sessionStorage.getItem('RecordSetPageSize') as string) : 50),
        numberOfResults: sessionStorage.getItem('RecordSetPageSize') || 50,
        startDate: '1900-01-01',
        endDate: new Date().toISOString().split('T')[0],
        importSlug: batchId
      }
    }),

    runTransactionRules: (slug: string) => api.get(`batch-importer/${ slug }/transactions/run-rule-automation`, {}),

    saveBankPreferences: async (name: string, preferences: ImportPreferences) => {
      const file = new File([JSON.stringify(preferences)], 'preferences.json', { type: 'application/json' })
      const { fileCode } = await AttachmentRepository.upload(file)
      return createImportConfig({ name, type: 'Bank', fileCode })
    },

    getImportConfigs: (): Promise<BatchConfig[]> => api.get('batch-importer-config'),
    createImportConfig,
  }
})(RestAPI)

export default ImportJobRepository
export type Identifier = string | number | undefined

export type Identifiable = {
  id: Identifier
}

export type Unique = {
  uuid: string
}

export type AccountRef = Identifiable & {
  name: string,
  type: string | undefined
}

export type Account = AccountRef & {
  account: {
    iban: string
    number: string,
    bic: string
    currency: string,
  },
  interest: {
    interest: number,
    periodicity: string
  },
  history: {
    firstTransaction: string,
    lastTransaction: string
  }
  type: any
  description: string,
  iconFileCode: string,
  savingGoals: SavingGoal[],
}

export type AccountReconcile = {
  period: number
  balance: {
    start: number
    end: number
  }
  computed?: {
    start: number
  }
}

export type Category = Identifiable & {
  name: string,
  description: string
  lastUsed: string
}

export type Currency = Identifiable & {
  enabled: boolean,
  code: string,
  name: string,
  symbol: string,
  numberDecimals?: number
}

export type Contract = Identifiable & {
  name: string,
  description?: string,
  company: AccountRef,
  start: string,
  end: string,
  fileToken?: string,

  terminated: boolean,
  notification: boolean,
  contractAvailable: boolean
}

export type Transaction = {
  id: Identifier,
  description: string,
  source: Account,
  destination: Account,
  metadata: {
    category?: string
    budget?: string,
    contract?: string,
    tags?: string[],
    failureCode?: string,
  }
  currency: string,
  amount: number,
  type: 'DEBIT' | 'CREDIT' | 'TRANSFER',
  dates: {
    transaction: string
  },
  split: []
}

export type ScheduledTransactionRange = {
  startDate: string,
  endDate: string,
}
export type ScheduledTransaction = {
  id: Identifier,
  name: string,
  description: string,
  amount: number,
  transferBetween: {
    source: AccountRef,
    destination: AccountRef,
  }
  activeBetween?: ScheduledTransactionRange,
  schedule: {
    periodicity: 'MONTHS' | 'YEARS' | 'WEEKS',
    interval: number
  }
}

export type SavingGoal = Identifiable & {
  name: string,
  goal: number,
  targetDate: string,
  reserved: number,
  monthsLeft: number,
}

export type Attachment = {
  fileCode: string,
}

export type BudgetExpense = {
  id: Identifier,
  name: string,
  expected: number,
}

export type Budget = {
  id: Identifier,
  name: string,
  income: number,
  expenses: BudgetExpense[],
  period: {
    startDate: string,
    until?: string
  }
}

export type PagedResponse<T> = {
  content: T[],
  info: Pagination
}

export type Pagination = {
  records: number,
  pageSize: number,
}

export type Balance = {
  balance: number
}

export type RuleGroup = {
  name: string
  sort: number
}

export type RuleField =
  'SOURCE_ACCOUNT'
  | 'TO_ACCOUNT'
  | 'DESCRIPTION'
  | 'AMOUNT'
  | 'CATEGORY'
  | 'CHANGE_TRANSFER_TO'
  | 'CHANGE_TRANSFER_FROM'
  | 'BUDGET'
  | 'CONTRACT'
  | 'TAGS'
export type RuleOperator = 'EQUALS' | 'CONTAINS' | 'STARTS_WITH' | 'MORE_THAN' | 'LESS_THAN'
export type RuleCondition = Identifiable & Unique & {
  field: RuleField
  operation: RuleOperator
  condition: string,
}
export type RuleChange = Identifiable & Unique & {
  field: RuleField
  change: string
}

export type Rule = Identifiable & {
  name: string
  restrictive: boolean
  description?: string
  active: boolean
  sort: number
  conditions: RuleCondition[]
  changes: RuleChange[]
}

export type ImportPreferences = {
  accountId: number,
  applyRules: boolean,
  generateAccounts: boolean
}

export type BatchConfig = Identifiable & {
  type: string
  name: string
  fileCode: string
}

export type MappingReference = {
  jobSlug: string,
  taskId: string
}

export type MappingExample = {
  date: string,
  amount: number,
  currency: string,
  description?: string,
  targetAccountId: number,
  targetAccountName: string
}

export type MappingDecision = {
  name: string,
  maskedIdentifier?: string,
  affectedTransactions?: number,
  tasks: MappingReference[],
  examples: MappingExample[]
}

export type AccountReview = {
  pendingDecisions: number,
  affectedTransactions?: number,
  decisions: MappingDecision[]
}

export type AutomaticImportSource = {
  name: string,
  accountName: string,
  lastCheck?: string,
  lastCompletedImport?: string,
  backlog: number,
  awaitingReview: boolean
}

export type ImportJob = Identifiable & {
  source?: string,
  targetAccountId?: number,
  pendingDecisions?: number,
  affectedTransactions?: number,
  status?: 'SETUP' | 'QUEUED' | 'IMPORTING' | 'REVIEW' | 'COMPLETED' | 'FAILED',
  slug: string,
  created: string,
  finished?: string,
  balance: {
    income: number,
    expense: number
  },
  config: {
    name: string
  }
}

export type ImportJobTask = {
  id: string,
  name: string,
  variables: any
}

export type ApiError = {
  message: string
  _embedded: {
    errors: {
      field?: string
      message: string
    }[]
  },
  _links: {
    help?: {
      href: string
    }[]
  }
}

export type UserProfile = {
  username?: string,
  theme: string,
  defaultCurrency?: Currency,
  currency: string
  mfa: boolean
}

export type DialogOptions = {
  open: () => void
}

export type OpenIdConfig = {
  authority: string,
  clientId: string,
  clientSecret: string
}

export type SpendingInsight = {
  type: 'UNUSUAL_AMOUNT' | 'UNUSUAL_FREQUENCY' | 'UNUSUAL_MERCHANT' | 'UNUSUAL_TIMING' | 'POTENTIAL_DUPLICATE' | 'BUDGET_EXCEEDED' | 'SPENDING_SPIKE' | 'UNUSUAL_LOCATION';
  category: string;
  severity: 'INFO' | 'WARNING' | 'ALERT';
  score: number;
  detectedDate: string;
  message: string;
  transactionId: number | null;
  metadata: Record<string, unknown>;
}

export type SpendingPattern = {
  type: 'RECURRING_MONTHLY' | 'RECURRING_WEEKLY' | 'SEASONAL' | 'INCREASING_TREND' | 'DECREASING_TREND';
  category: string;
  confidence: number;
  detectedDate: string;
  metadata?: Record<string, any>;
}

export type HealthRating = 'AT_RISK' | 'FAIR' | 'GOOD' | 'EXCELLENT'

export type HealthStatus = 'COMPLETE' | 'PROVISIONAL' | 'INSUFFICIENT_DATA'

export type HealthComponent = {
  type: 'SAVINGS_RATE' | 'DEBT_TO_INCOME' | 'BUDGET_ADHERENCE'
  available: boolean
  unavailableReason?: 'NO_INCOME' | 'NO_BUDGET' | null
  value: number | null
  score: number | null
  weight: number
  details: Record<string, unknown>
}

export type FinancialHealth = {
  period: string
  score: number | null
  rating: HealthRating | null
  status: HealthStatus
  windowMonths: number
  algorithmVersion: number
  currency: string
  computedAt: string
  components: HealthComponent[]
}

export enum AvailableSetting {
  RecordSetPageSize='RecordSetPageSize',
  AutocompleteLimit='AutocompleteLimit',
  RegistrationOpen='RegistrationOpen'
}

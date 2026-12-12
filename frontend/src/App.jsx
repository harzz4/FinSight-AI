import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import {
  createTransaction,
  deleteTransaction,
  getMLInsights,
  getSummary,
  getTransactions,
  suggestCategory
} from './api'
import './App.css'

const navItems = [
  ['▦', 'Dashboard'],
  ['↔', 'Transactions'],
  ['◷', 'Budget'],
  ['◉', 'Analytics'],
  ['✧', 'AI Assistant'],
]

const EXPENSE_CATEGORIES = [
  'Food & Groceries',
  'Dining & Takeaway',
  'Bills & Utilities',
  'Shopping',
  'Transport',
  'Fuel',
  'Rent',
  'Healthcare',
  'Personal Care',
  'Subscriptions',
  'Household',
  'Entertainment',
  'Education',
  'Travel',
  'Gifts & Donations',
  'Other'
]

const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investment',
  'Other'
]

const CURRENCY = value =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2
  })}`

const readStoredValue = (key, fallback) => {
  try {
    return window.localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

const readStoredSession = () => {
  try {
    return window.sessionStorage.getItem('finsight.sessionToken') || ''
  } catch {
    return ''
  }
}

const readStoredBudget = () => {
  const value = Number(readStoredValue('finsight.monthlyBudget', '25000'))
  return Number.isFinite(value) && value > 0 ? value : 25000
}

const getRequestError = (error, fallback) => {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    const messages = detail.map(item => item.msg).filter(Boolean)
    if (messages.length) return messages.join(' ')
  }
  return fallback
}

const fieldStyle = {
  display: 'block',
  width: '100%',
  padding: '12px',
  marginTop: '8px',
  marginBottom: '16px',
  background: '#1a2740',
  color: '#ffffff',
  border: '1px solid #35405c',
  borderRadius: '8px',
  boxSizing: 'border-box'
}

function App() {
  const [active, setActive] = useState('Dashboard')
  const [hasSession, setHasSession] = useState(() => Boolean(readStoredSession()))
  const [transactions, setTransactions] = useState([])
  const [summary, setSummary] = useState({
    total_income: 0,
    total_expenses: 0,
    balance: 0
  })
  const [mlInsights, setMlInsights] = useState(null)
  const [mlError, setMlError] = useState('')

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [apiError, setApiError] = useState('')
  const [transactionError, setTransactionError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [notice, setNotice] = useState('')
  const [budgetError, setBudgetError] = useState('')
  const [categorySuggestionMessage, setCategorySuggestionMessage] = useState('')
  const [suggestingCategory, setSuggestingCategory] = useState(false)
  const [showTransactionForm, setShowTransactionForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [transactionForm, setTransactionForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Food & Groceries',
    otherCategory: '',
    description: ''
  })

  const [budget, setBudget] = useState(readStoredBudget)
  const budgetRef = useRef(budget)
  const [budgetInput, setBudgetInput] = useState(() => String(readStoredBudget()))
  const [showBudgetEditor, setShowBudgetEditor] = useState(false)
  const [savingBudget, setSavingBudget] = useState(false)
  const [transactionQuery, setTransactionQuery] = useState('')
  const [transactionTypeFilter, setTransactionTypeFilter] = useState('all')
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false)
  const [globalSearchQuery, setGlobalSearchQuery] = useState('')
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef(null)

  const [message, setMessage] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [isChatExpanded, setIsChatExpanded] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Hello! I’m your FinSight AI financial assistant. Ask me about your income, expenses, budget or savings.'
    }
  ])

  const [profileName, setProfileName] = useState(() =>
    readStoredValue('finsight.profileName', 'User')
  )
  const [loginName, setLoginName] = useState(() =>
    readStoredValue('finsight.profileName', 'User')
  )
  const [loginError, setLoginError] = useState('')
  const displayName = profileName.trim() || 'User'

  // Load data from the backend
  const fetchFinancialData = useCallback(async ({ background = false, budgetValue = budgetRef.current } = {}) => {
    if (background) setRefreshing(true)
    else setLoading(true)

    try {
      const [transactionsResponse, summaryResponse, mlResponse] =
        await Promise.all([
          getTransactions(),
          getSummary(),
          getMLInsights(budgetValue).catch(() => {
            return null
          })
        ])

      setTransactions(transactionsResponse)
      setSummary(summaryResponse)
      setMlInsights(mlResponse)
      setMlError(mlResponse ? '' : 'Financial insights are temporarily unavailable. Your transactions and summary are still up to date.')
      setApiError('')
      return true
    } catch (error) {
      setApiError(
        error.response?.data?.detail ||
        'Unable to load financial data. Check that the backend is running and reachable.'
      )
      return false
    } finally {
      if (background) setRefreshing(false)
      else setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!hasSession) return undefined
    const timer = window.setTimeout(() => {
      void fetchFinancialData()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [fetchFinancialData, hasSession])

  useEffect(() => {
    if (!globalSearchOpen) return undefined
    const handleEscape = event => {
      if (event.key === 'Escape') setGlobalSearchOpen(false)
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [globalSearchOpen])

  useEffect(() => {
    if (!profileMenuOpen) return undefined
    const handleOutsideClick = event => {
      if (!profileMenuRef.current?.contains(event.target)) setProfileMenuOpen(false)
    }
    const handleEscape = event => {
      if (event.key === 'Escape') setProfileMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [profileMenuOpen])

  useEffect(() => {
    try {
      window.localStorage.setItem('finsight.monthlyBudget', String(budget))
    } catch { /* Keep the preference for the current session if storage is blocked. */ }
  }, [budget])

  useEffect(() => {
    try {
      window.localStorage.setItem('finsight.profileName', profileName)
    } catch { /* Keep the preference for the current session if storage is blocked. */ }
  }, [profileName])

  // Current month's transactions
  const currentMonthTransactions = useMemo(() => {
    const now = new Date()

    return transactions.filter(item => {
      const date = new Date(item.date)

      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      )
    })
  }, [transactions])

  const monthlyExpenses = currentMonthTransactions
    .filter(item => item.type === 'expense')
    .reduce((total, item) => total + Number(item.amount), 0)

  const monthlyIncome = currentMonthTransactions
    .filter(item => item.type === 'income')
    .reduce((total, item) => total + Number(item.amount), 0)

  const remaining = budget - monthlyExpenses
  const budgetUsage = budget > 0
    ? (monthlyExpenses / budget) * 100
    : 0

  const expenseCategories = useMemo(() => {
    return currentMonthTransactions
      .filter(item => item.type === 'expense')
      .reduce((result, item) => {
        const category = item.category || 'Other'
        result[category] = (result[category] || 0) + Number(item.amount)
        return result
      }, {})
  }, [currentMonthTransactions])

  const filteredTransactions = useMemo(() => {
    const query = transactionQuery.trim().toLocaleLowerCase()
    return transactions.filter(item => {
      const matchesType = transactionTypeFilter === 'all' || item.type === transactionTypeFilter
      const searchableText = [item.title, item.category, item.description, item.type]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()
      return matchesType && (!query || searchableText.includes(query))
    })
  }, [transactions, transactionQuery, transactionTypeFilter])

  const globalSearchPages = useMemo(() => {
    const pages = ['Dashboard', 'Transactions', 'Budget', 'Analytics', 'AI Assistant', 'Settings']
    const query = globalSearchQuery.trim().toLocaleLowerCase()
    return query ? pages.filter(page => page.toLocaleLowerCase().includes(query)) : pages
  }, [globalSearchQuery])

  const globalSearchTransactions = useMemo(() => {
    const query = globalSearchQuery.trim().toLocaleLowerCase()
    if (!query) return []
    return transactions.filter(item => {
      const searchableText = [item.title, item.category, item.description, item.type, item.date]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()
      return searchableText.includes(query)
    }).slice(0, 8)
  }, [transactions, globalSearchQuery])

  const categoryColors = [
    '#bd83f4',
    '#51b9d5',
    '#45c7a3',
    '#f3bc68',
    '#e77c9d',
    '#8b9cf4'
  ]

  const monthName = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric'
  })

  // Add transaction
  const handleAddTransaction = async event => {
    event.preventDefault()
    setTransactionError('')
    setCategorySuggestionMessage('')

    const finalCategory =
      transactionForm.category === 'Other'
        ? transactionForm.otherCategory.trim()
        : transactionForm.category

    if (!finalCategory) {
      setTransactionError('Please enter a category.')
      return
    }

    if (!transactionForm.title.trim()) {
      setTransactionError('Please enter a transaction title.')
      return
    }

    if (!Number.isFinite(Number(transactionForm.amount)) || Number(transactionForm.amount) <= 0) {
      setTransactionError('Amount must be greater than zero.')
      return
    }

    setSaving(true)

    try {
      await createTransaction({
        title: transactionForm.title.trim(),
        amount: Number(transactionForm.amount),
        type: transactionForm.type,
        category: finalCategory,
        description: transactionForm.description.trim() || null
      })

      const refreshed = await fetchFinancialData({ background: true })
      setShowTransactionForm(false)
      setTransactionForm({
        title: '',
        amount: '',
        type: 'expense',
        category: 'Food & Groceries',
        otherCategory: '',
        description: ''
      })
      setNotice(refreshed
        ? 'Transaction saved successfully.'
        : 'Transaction saved, but the latest data could not be reloaded. Use Refresh to try again.')
    } catch (error) {
      setTransactionError(
        getRequestError(error, 'Unable to save transaction. Please try again.')
      )
    } finally {
      setSaving(false)
    }
  }

  const handleSuggestCategory = async () => {
    const title = transactionForm.title.trim()
    if (!title) {
      setTransactionError('Enter a transaction title before requesting a category suggestion.')
      return
    }

    setSuggestingCategory(true)
    setTransactionError('')
    setCategorySuggestionMessage('')
    try {
      const result = await suggestCategory({
        title,
        description: transactionForm.description.trim(),
        type: transactionForm.type
      })
      setTransactionForm(previous => ({
        ...previous,
        category: result.category,
        otherCategory: ''
      }))
      setCategorySuggestionMessage(`Suggested category: ${result.category}.`)
    } catch (error) {
      setTransactionError(
        getRequestError(error, 'Unable to suggest a category right now.')
      )
    } finally {
      setSuggestingCategory(false)
    }
  }

  // Delete transaction
  const handleDeleteTransaction = async id => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this transaction?'
    )

    if (!confirmed) {
      setNotice('Transaction was kept.')
      return
    }

    setDeletingId(id)
    setDeleteError('')

    try {
      await deleteTransaction(id)
      const refreshed = await fetchFinancialData({ background: true })
      setNotice(refreshed
        ? 'Transaction deleted.'
        : 'Transaction deleted, but the latest data could not be reloaded. Use Refresh to try again.')
    } catch (error) {
      setDeleteError(
        getRequestError(error, 'Unable to delete transaction. Please try again.')
      )
    } finally {
      setDeletingId(null)
    }
  }

  const handleRefreshFinancialData = async () => {
    setNotice('')
    if (await fetchFinancialData({ background: true })) {
      setNotice('Financial data refreshed.')
    }
  }

  // Update monthly budget
  const handleBudgetSave = async () => {
    const value = Number(budgetInput)

    if (!Number.isFinite(value) || value <= 0) {
      setBudgetError('Enter a budget greater than zero.')
      return
    }

    budgetRef.current = value
    setSavingBudget(true)
    setBudget(value)
    setBudgetInput(String(value))
    setBudgetError('')
    setShowBudgetEditor(false)
    const refreshed = await fetchFinancialData({ background: true, budgetValue: value })
    setNotice(refreshed
      ? 'Monthly budget saved and financial insights updated.'
      : 'Monthly budget saved. Financial insights could not be refreshed.')
    setSavingBudget(false)
  }

  // Answer common finance questions from saved transactions and preferences.
  const generateAssistantReply = question => {
    const q = question.toLowerCase()

    if (
      q.includes('spend') ||
      q.includes('expense') ||
      q.includes('spent')
    ) {
      return `You have spent ${CURRENCY(monthlyExpenses)} this month. Your monthly budget is ${CURRENCY(budget)}. You have ${CURRENCY(remaining)} remaining.`
    }

    if (q.includes('income') || q.includes('earn')) {
      return `Your total recorded income is ${CURRENCY(summary.total_income)}. Your income recorded this month is ${CURRENCY(monthlyIncome)}.`
    }

    if (
      q.includes('balance') ||
      q.includes('money left') ||
      q.includes('net worth')
    ) {
      return `Your current recorded balance is ${CURRENCY(summary.balance)}. This is calculated from all recorded income minus expenses.`
    }

    if (q.includes('budget')) {
      return `Your monthly budget is ${CURRENCY(budget)}. You have used ${budgetUsage.toFixed(1)}% of it and have ${CURRENCY(remaining)} remaining.`
    }

    if (
      q.includes('save') ||
      q.includes('saving') ||
      q.includes('tips')
    ) {
      if (remaining < 0) {
        return `Your expenses have exceeded your monthly budget by ${CURRENCY(Math.abs(remaining))}. Try reviewing optional spending, subscriptions and shopping expenses first.`
      }

      return `You have ${CURRENCY(remaining)} remaining this month. A useful starting point is to set aside a fixed portion of your remaining money, review recurring subscriptions and avoid unnecessary purchases.`
    }

    if (
      q.includes('category') ||
      q.includes('categories') ||
      q.includes('where')
    ) {
      const categories = Object.entries(expenseCategories)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)

      if (!categories.length) {
        return 'There are no expense transactions recorded for this month yet.'
      }

      return 'Your highest spending categories this month are: ' +
        categories.map(([name, amount]) =>
          `${name}: ${CURRENCY(amount)}`
        ).join(', ') + '.'
    }

    if (q.includes('transaction')) {
      return `You currently have ${transactions.length} transactions recorded in total, including ${currentMonthTransactions.length} this month.`
    }

    const recommendation =
      mlInsights?.insights?.recommendations?.[0]

    if (recommendation) {
      return recommendation
    }

    return 'I can currently help you check your income, expenses, balance, monthly budget and spending categories. Try asking: "How much did I spend this month?"'
  }

  const sendMessage = () => {
    const question = message.trim()
    if (!question || chatLoading) return

    setMessages(previous => [
      ...previous,
      { role: 'user', text: question }
    ])

    setMessage('')
    setChatLoading(true)

    // Small delay to make the chat interaction feel natural.
    setTimeout(() => {
      const answer = generateAssistantReply(question)

      setMessages(previous => [
        ...previous,
        { role: 'ai', text: answer }
      ])

      setChatLoading(false)
    }, 350)
  }

  const openAddTransaction = () => {
    setTransactionError('')
    setShowTransactionForm(true)
  }

  const navigate = page => {
    setActive(page)
    setIsChatExpanded(false)
    setGlobalSearchOpen(false)
    setProfileMenuOpen(false)
  }

  const handleLocalSignIn = event => {
    event.preventDefault()
    const name = loginName.trim()
    if (!name) {
      setLoginError('Enter a profile name to open this workspace.')
      return
    }

    setProfileName(name)
    setLoginError('')
    try {
      const token = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
      window.sessionStorage.setItem('finsight.sessionToken', token)
    } catch {
      // The workspace remains usable for this tab if browser storage is disabled.
    }
    setHasSession(true)
  }

  const handleLogout = () => {
    try {
      window.sessionStorage.removeItem('finsight.sessionToken')
      window.sessionStorage.removeItem('finsight.authToken')
      window.localStorage.removeItem('finsight.authToken')
    } catch {
      // Sign out for the current app instance even if storage is unavailable.
    }

    setHasSession(false)
    setLoginName(profileName)
    setActive('Dashboard')
    setIsChatExpanded(false)
    setGlobalSearchOpen(false)
    setGlobalSearchQuery('')
    setProfileMenuOpen(false)
    setMessages([{
      role: 'ai',
      text: 'Hello! I’m your FinSight AI financial assistant. Ask me about your income, expenses, budget or savings.'
    }])
    setMessage('')
    setTransactions([])
    setSummary({ total_income: 0, total_expenses: 0, balance: 0 })
    setMlInsights(null)
    setApiError('')
    setNotice('')
  }

  const openGlobalSearchResult = (page, transactionSearch = false) => {
    if (transactionSearch) setTransactionQuery(globalSearchQuery.trim())
    navigate(page)
  }

  const renderTransactionRows = list => {
    if (loading) return <p className="empty-state">Loading transactions...</p>

    if (apiError) return <p className="error-message">{apiError}</p>

    if (!list.length && transactions.length > 0) {
      return (
        <p className="empty-state">
          No transactions match your search. Try another term or filter.
        </p>
      )
    }

    if (!list.length) {
      return (
        <div className="empty-state">
          <div style={{ fontSize: 32 }}>↔</div>
          <h3>No transactions yet</h3>
          <p>Add your first transaction to see your financial activity here.</p>
          <button className="primary-button" onClick={openAddTransaction}>
            + Add transaction
          </button>
        </div>
      )
    }

    return list.map(item => (
      <div className="transaction-row" key={item.id}>
        <div className="transaction-icon">
          {item.type === 'income' ? '💰' : '💳'}
        </div>

        <div className="transaction-info">
          <strong>{item.title}</strong>
          <small>
            {item.category} · {new Date(item.date).toLocaleDateString('en-IN')}
          </small>
        </div>

        <strong className={item.type === 'income' ? 'positive' : 'amount'}>
          {item.type === 'income' ? '+' : '−'}
          {CURRENCY(item.amount)}
        </strong>

        <button
          className="delete-button"
          title="Delete transaction"
          aria-label={`Delete ${item.title}`}
          disabled={deletingId === item.id}
          onClick={() => handleDeleteTransaction(item.id)}
        >
          {deletingId === item.id ? '…' : '✕'}
        </button>
      </div>
    ))
  }

  const renderCategoryBreakdown = () => {
    const entries = Object.entries(expenseCategories)
      .sort((a, b) => b[1] - a[1])

    if (!entries.length) {
      return <p className="empty-state">No expenses recorded this month.</p>
    }

    return entries.map(([name, amount], index) => {
      const percentage = monthlyExpenses > 0
        ? (amount / monthlyExpenses) * 100
        : 0

      const color = categoryColors[index % categoryColors.length]

      return (
        <div className="category-row" key={name}>
          <span
            className="category-dot"
            style={{ background: color }}
          />
          <span>{name}</span>
          <strong>{CURRENCY(amount)}</strong>
          <div className="mini-track">
            <div
              style={{
                width: `${percentage}%`,
                background: color
              }}
            />
          </div>
        </div>
      )
    })
  }

  const renderStats = () => (
    <section className="stats-grid">
      <div className="stat-card">
        <div className="stat-heading">TOTAL BALANCE <span>↗</span></div>
        <h2>{CURRENCY(summary.balance)}</h2>
        <p className="positive">All recorded transactions</p>
      </div>

      <div className="stat-card">
        <div className="stat-heading">TOTAL INCOME <span>↙</span></div>
        <h2>{CURRENCY(summary.total_income)}</h2>
        <p className="positive">All recorded income</p>
      </div>

      <div className="stat-card">
        <div className="stat-heading">TOTAL EXPENSES <span>↗</span></div>
        <h2>{CURRENCY(summary.total_expenses)}</h2>
        <p className="negative">All recorded expenses</p>
      </div>
    </section>
  )

  const renderDashboard = () => (
    <>
      {renderStats()}

      <section className="dashboard-grid">
        <div className="panel budget-panel">
          <div className="panel-header">
            <div>
              <h3>Budgeting & Expenses</h3>
              <p>Track where your money goes</p>
            </div>
            <span className="period-button">{monthName}</span>
          </div>

          <div className="budget-content">
            <div className="budget-total">
              <small>TOTAL MONTHLY BUDGET</small>
              <h2>{CURRENCY(budget)}</h2>
              <span className={remaining >= 0 ? 'positive' : 'negative'}>
                {remaining >= 0 ? 'Within budget' : 'Budget exceeded'}
              </span>
            </div>

            <div className="budget-breakdown">
              {renderCategoryBreakdown()}
            </div>
          </div>

          <div className="budget-footer">
            <span>Spent <strong>{CURRENCY(monthlyExpenses)}</strong></span>
            <span>
              Remaining{' '}
              <strong className={remaining >= 0 ? 'positive' : 'negative'}>
                {CURRENCY(remaining)}
              </strong>
            </span>
          </div>
        </div>

        <div className="insight-card">
          <div className="insight-icon">✦</div>
          <span className="eyebrow">AI POWERED INSIGHT</span>

          <h3>
            {mlInsights?.insights?.top_spending_category
              ? `Highest spending: ${mlInsights.insights.top_spending_category}`
              : 'Your spending insights'}
          </h3>

          <p>
            {mlInsights?.insights?.recommendations?.[0] ||
              'Add more transactions to receive personalised financial insights.'}
          </p>

          <div className="insight-progress">
            <div style={{
              width: `${Math.min(Math.max(budgetUsage, 0), 100)}%`
            }} />
          </div>

          <small>{budgetUsage.toFixed(1)}% of budget used</small>

          <button onClick={() => navigate('AI Assistant')}>
            Explore insights →
          </button>
        </div>

        <div className="panel chart-panel">
          <div className="panel-header">
            <div>
              <h3>Spending by Category</h3>
              <p>{monthName}</p>
            </div>
          </div>

          {renderCategoryBreakdown()}
        </div>

        <div className="panel monthly-panel">
          <div className="panel-header">
            <div>
              <h3>Monthly Budget Overview</h3>
              <p>{monthName}</p>
            </div>
            <span className="purple-badge">
              {budgetUsage.toFixed(1)}% used
            </span>
          </div>

          <div className="budget-bar">
            <div style={{
              width: `${Math.min(Math.max(budgetUsage, 0), 100)}%`
            }} />
          </div>

          <div className="monthly-numbers">
            <div>
              <small>Total budget</small>
              <strong>{CURRENCY(budget)}</strong>
            </div>
            <div>
              <small>Spent</small>
              <strong>{CURRENCY(monthlyExpenses)}</strong>
            </div>
            <div>
              <small>Remaining</small>
              <strong className={remaining >= 0 ? 'positive' : 'negative'}>
                {CURRENCY(remaining)}
              </strong>
            </div>
          </div>

          <button className="outline-button" onClick={openAddTransaction}>
            + Add transaction
          </button>
        </div>

        <div className="panel transactions-panel">
          <div className="panel-header">
            <div>
              <h3>Recent Transactions</h3>
              <p>Your latest financial activity</p>
            </div>
            <button className="view-all" onClick={() => navigate('Transactions')}>
              View all →
            </button>
          </div>

          <div className="transaction-list">
            {renderTransactionRows(transactions.slice(0, 5))}
          </div>
        </div>
      </section>
    </>
  )

  const renderTransactions = () => (
    <>
      {renderStats()}

      <section className="panel page-panel">
        <div className="panel-header">
          <div>
            <h3>All Transactions</h3>
            <p>Manage your income and expenses</p>
          </div>

          <button className="primary-button" onClick={openAddTransaction}>
            + Add transaction
          </button>
        </div>

        <div className="transaction-filters">
          <label className="sr-only" htmlFor="transaction-search">Search transactions</label>
          <input
            id="transaction-search"
            type="search"
            value={transactionQuery}
            onChange={event => setTransactionQuery(event.target.value)}
            placeholder="Search title, category or description"
          />
          <label className="sr-only" htmlFor="transaction-type-filter">Filter by type</label>
          <select
            id="transaction-type-filter"
            value={transactionTypeFilter}
            onChange={event => setTransactionTypeFilter(event.target.value)}
          >
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>
        </div>
        {deleteError && <p className="error-message" role="alert">{deleteError}</p>}
        <div className="transaction-list full-transaction-list">
          {renderTransactionRows(filteredTransactions)}
        </div>
      </section>
    </>
  )

  const renderBudget = () => (
    <>
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-heading">MONTHLY BUDGET</div>
          <h2>{CURRENCY(budget)}</h2>
          <p>For {monthName}</p>
        </div>

        <div className="stat-card">
          <div className="stat-heading">MONTHLY SPENDING</div>
          <h2>{CURRENCY(monthlyExpenses)}</h2>
          <p className="negative">Current month expenses</p>
        </div>

        <div className="stat-card">
          <div className="stat-heading">REMAINING BUDGET</div>
          <h2>{CURRENCY(remaining)}</h2>
          <p className={remaining >= 0 ? 'positive' : 'negative'}>
            {remaining >= 0 ? 'Available to spend' : 'Over budget'}
          </p>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-header">
          <div>
            <h3>Monthly Budget</h3>
            <p>Monitor your spending limit</p>
          </div>
          <button
            className="outline-button"
            onClick={() => {
              setBudgetInput(String(budget))
              setBudgetError('')
              setShowBudgetEditor(true)
            }}
          >
            Edit budget
          </button>
        </div>

        <div className="budget-large">
          <div className="budget-large-numbers">
            <span>Spent: {CURRENCY(monthlyExpenses)}</span>
            <span>Budget: {CURRENCY(budget)}</span>
          </div>

          <div className="budget-bar large">
            <div style={{
              width: `${Math.min(Math.max(budgetUsage, 0), 100)}%`
            }} />
          </div>

          <h2>{budgetUsage.toFixed(1)}% used</h2>
          <p>
            {remaining >= 0
              ? `${CURRENCY(remaining)} remaining in your monthly budget.`
              : `You have exceeded your budget by ${CURRENCY(Math.abs(remaining))}.`}
          </p>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-header">
          <div>
            <h3>Category-wise Spending</h3>
            <p>Where your money goes</p>
          </div>
        </div>
        <div className="budget-breakdown">
          {renderCategoryBreakdown()}
        </div>
      </section>
    </>
  )

  const renderAnalytics = () => {
    const categories = Object.entries(expenseCategories)
      .sort((a, b) => b[1] - a[1])

    const highest = categories[0]

    return (
      <>
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-heading">MONTHLY INCOME</div>
            <h2>{CURRENCY(monthlyIncome)}</h2>
            <p>Current month</p>
          </div>

          <div className="stat-card">
            <div className="stat-heading">MONTHLY EXPENSES</div>
            <h2>{CURRENCY(monthlyExpenses)}</h2>
            <p>Current month</p>
          </div>

          <div className="stat-card">
            <div className="stat-heading">TRANSACTIONS</div>
            <h2>{currentMonthTransactions.length}</h2>
            <p>Current month</p>
          </div>
        </section>

        <section className="panel page-panel">
          <div className="panel-header">
            <div>
              <h3>Spending Analytics</h3>
              <p>Category analysis for {monthName}</p>
            </div>
          </div>

          {categories.length ? (
            <div className="analytics-list">
              {categories.map(([name, amount], index) => {
                const percentage = monthlyExpenses
                  ? amount / monthlyExpenses * 100
                  : 0

                return (
                  <div className="analytics-category" key={name}>
                    <div className="analytics-category-heading">
                      <strong>{name}</strong>
                      <span>{CURRENCY(amount)}</span>
                    </div>
                    <div className="budget-bar">
                      <div
                        style={{
                          width: `${percentage}%`,
                          background: categoryColors[index % categoryColors.length]
                        }}
                      />
                    </div>
                    <small>{percentage.toFixed(1)}% of monthly expenses</small>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="empty-state">Add expenses to see your analytics.</p>
          )}
        </section>

        <section className="panel page-panel">
          <div className="panel-header">
            <div>
              <h3>Financial Insights</h3>
              <p>Insights generated from your recorded financial data</p>
            </div>
          </div>

          {highest ? (
            <div className="analytics-highlight">
              <span className="eyebrow">TOP SPENDING CATEGORY</span>
              <h2>{highest[0]}</h2>
              <p>{CURRENCY(highest[1])} spent this month.</p>
            </div>
          ) : (
            <p>No spending data available yet.</p>
          )}

          {mlInsights?.insights?.recommendations?.length ? (
            <div className="recommendation-list">
              <h3>ML Recommendations</h3>
              {mlInsights.insights.recommendations.map((item, index) => (
                <p key={index}>✦ {item}</p>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              {transactions.length
                ? 'Insights could not be generated from the current transaction history.'
                : 'Add transactions to generate financial recommendations.'}
            </p>
          )}
        </section>
      </>
    )
  }

  const renderAssistant = () => (
    <section className="panel page-panel assistant-page">
      <div className="panel-header">
        <div>
          <h3>FinSight AI Assistant</h3>
          <p>Your financial companion</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span className="assistant-online-label">● ONLINE</span>
          {isChatExpanded && (
            <button
              className="outline-button"
              type="button"
              onClick={() => setIsChatExpanded(false)}
              title="Collapse chat"
            >
              Collapse chat ✕
            </button>
          )}
        </div>
      </div>

      <div className="assistant-page-messages">
        {messages.map((item, index) => (
          <div className={`chat-message ${item.role}`} key={index}>
            {item.role === 'ai' && <div className="chat-ai-icon">✦</div>}
            <div className="chat-bubble">{item.text}</div>
          </div>
        ))}
        {chatLoading && <p className="chat-typing">FinSight is thinking...</p>}
      </div>

      <div className="assistant-page-compose">
        <input
          value={message}
          onChange={event => setMessage(event.target.value)}
          onKeyDown={event => event.key === 'Enter' && sendMessage()}
          placeholder="Ask about your finances..."
        />
        <button onClick={sendMessage} disabled={chatLoading || !message.trim()} aria-label="Send message">
          ➤
        </button>
      </div>

      <div className="suggestions">
        <small>TRY ASKING</small>
        {[
          'How much did I spend this month?',
          'Give me saving tips',
          'Which category do I spend the most on?'
        ].map(question => (
          <button
            key={question}
            onClick={() => setMessage(question)}
          >
            {question} <span>↗</span>
          </button>
        ))}
      </div>

      <p className="chat-disclaimer">
        Replies use your recorded transactions and built-in financial guidance.
      </p>
    </section>
  )

  const renderSettings = () => (
    <section className="panel page-panel">
      <div className="panel-header">
        <div>
          <h3>Settings</h3>
          <p>Manage your personal FinSight preferences</p>
        </div>
      </div>

      <div className="settings-content">
        <div className="settings-item">
          <div>
            <strong>Profile name</strong>
            <p>Change the name displayed in your dashboard.</p>
          </div>
          <input
            aria-label="Profile name"
            maxLength={40}
            value={profileName}
            onChange={event => setProfileName(event.target.value)}
            onBlur={() => setProfileName(current => current.trim() || 'User')}
            style={fieldStyle}
          />
          <small className="settings-saved">Saved automatically on this device</small>
        </div>

        <div className="settings-item">
          <div>
            <strong>Monthly budget</strong>
            <p>Manage your current monthly spending limit.</p>
          </div>
          <button
            className="outline-button"
            onClick={() => navigate('Budget')}
          >
            Manage budget
          </button>
        </div>

        <div className="settings-item">
          <div>
            <strong>Financial data</strong>
            <p>Refresh transactions and financial summary from the backend.</p>
          </div>
          <button
            className="outline-button"
            onClick={handleRefreshFinancialData}
            disabled={refreshing}
          >
            {refreshing ? 'Refreshing…' : 'Refresh data'}
          </button>
        </div>

        <div className="settings-item">
          <div>
            <strong>Workspace data</strong>
            <p>Transactions are stored by the backend. Your profile and monthly budget are saved in this browser.</p>
          </div>
        </div>

        <div className="settings-item">
          <div>
            <strong>Workspace session</strong>
            <p>Sign out of this browser session and return to the workspace welcome screen.</p>
          </div>
          <button className="outline-button signout-button" type="button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </section>
  )

  const pageContent = {
    Dashboard: renderDashboard,
    Transactions: renderTransactions,
    Budget: renderBudget,
    Analytics: renderAnalytics,
    'AI Assistant': renderAssistant,
    Settings: renderSettings
  }

  const pageTitles = {
    Dashboard: 'Financial Overview',
    Transactions: 'Transactions',
    Budget: 'Budget',
    Analytics: 'Analytics',
    'AI Assistant': 'AI Assistant',
    Settings: 'Settings'
  }

  if (!hasSession) {
    return (
      <main className="login-shell">
        <section className="login-card" aria-labelledby="login-title">
          <div className="login-brand-icon">✳</div>
          <p className="login-eyebrow">YOUR PERSONAL FINANCE WORKSPACE</p>
          <h1 id="login-title">Welcome to FinSight <span>AI</span></h1>
          <p className="login-description">Enter your profile name to continue to this local workspace.</p>
          <form onSubmit={handleLocalSignIn}>
            <label htmlFor="workspace-profile-name">Profile name</label>
            <input
              id="workspace-profile-name"
              autoComplete="name"
              maxLength={40}
              value={loginName}
              onChange={event => setLoginName(event.target.value)}
              autoFocus
            />
            {loginError && <p className="login-error" role="alert">{loginError}</p>}
            <button className="login-submit" type="submit">Continue to workspace</button>
          </form>
          <p className="login-local-note">This app uses a browser session for this local workspace. It does not use account passwords or server-side authentication.</p>
        </section>
      </main>
    )
  }

  return (
    <div className="app-shell">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✳</div>
          <div>
            <h2>FinSight <span>AI</span></h2>
            <small>SMARTER FINANCES</small>
          </div>
        </div>

        <button className="profile profile-link" type="button" onClick={() => navigate('Settings')}>
          <div className="avatar">{displayName.charAt(0).toUpperCase()}</div>
          <div>
            <strong>{displayName}</strong>
            <small>Personal Account</small>
          </div>
        </button>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          {navItems.map(([icon, label]) => (
            <button
              key={label}
              className={`nav-item ${active === label ? 'selected' : ''}`}
              onClick={() => navigate(label)}
            >
              <span>{icon}</span>
              {label}
              {label === 'AI Assistant' && (
                <span className="new-tag">AI</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <div className="upgrade-icon">✦</div>
            <strong>Financial freedom starts here.</strong>
            <p>Make smarter decisions with AI-powered insights.</p>
            <button onClick={() => navigate('AI Assistant')}>
              Explore AI →
            </button>
          </div>

          <button
            className={`nav-item ${active === 'Settings' ? 'selected' : ''}`}
            onClick={() => navigate('Settings')}
          >
            <span>⚙</span> Settings
          </button>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">
              Workspace / <span>{active}</span>
            </p>
            <h1>{pageTitles[active] || active}</h1>
            <p className="subheading">
              Welcome back, {displayName}. Here's your financial snapshot.
            </p>
          </div>

          <div className="top-actions">
            <button
              className="icon-button"
              title="Search FinSight"
              aria-label="Search FinSight"
              onClick={() => {
                setIsChatExpanded(false)
                setProfileMenuOpen(false)
                setGlobalSearchQuery('')
                setGlobalSearchOpen(true)
              }}
            >
              ⌕
            </button>
            <button
              className={`icon-button notification ${refreshing ? 'spinning' : ''}`}
              title="Refresh financial data"
              aria-label="Refresh financial data"
              onClick={handleRefreshFinancialData}
              disabled={refreshing}
            >
              ↻
            </button>
            <div className="profile-menu-anchor" ref={profileMenuRef} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget)) setProfileMenuOpen(false)
            }}>
              <button
                className="profile-trigger"
                type="button"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label={`Open ${displayName}'s profile menu`}
                onClick={() => {
                  setIsChatExpanded(false)
                  setGlobalSearchOpen(false)
                  setProfileMenuOpen(open => !open)
                }}
              >
                <span className="top-avatar">{displayName.charAt(0).toUpperCase()}</span>
                <span className="user-name">
                  {displayName}
                  <small>Personal</small>
                </span>
              </button>
              {profileMenuOpen && (
                <div className="profile-menu" role="menu">
                  <div className="profile-menu-heading">
                    <strong>{displayName}</strong>
                    <small>Personal workspace</small>
                  </div>
                  <button type="button" role="menuitem" onClick={() => navigate('Settings')}>
                    Profile &amp; account settings
                  </button>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {apiError && <div className="error-banner" role="alert">{apiError}</div>}
        {!apiError && mlError && <div className="info-banner" role="status">{mlError}</div>}
        {notice && <div className="success-banner" role="status">{notice}</div>}

        {isChatExpanded ? (
          renderAssistant()
        ) : loading ? (
          <div className="page-loading">Loading your financial data...</div>
        ) : (
          (pageContent[active] || renderDashboard)()
        )}
      </main>

      {/* RIGHT AI PANEL: hidden while the expanded assistant is open */}
      {!isChatExpanded && active !== 'AI Assistant' && (
      <aside className="assistant-panel">
        <div className="assistant-header">
          <div className="assistant-brand">
            <div className="assistant-logo">✦</div>
            <div>
              <strong>FinSight AI</strong>
              <small>Your financial companion</small>
            </div>
          </div>
          <button
            className="icon-button"
            title="Expand AI Assistant"
            aria-label="Expand AI Assistant"
            onClick={() => setIsChatExpanded(true)}
          >
            ⤢
          </button>
        </div>

        <div className="assistant-status">
          <span /> FINANCIAL ASSISTANT ONLINE
        </div>

        <div className="chat-area">
          <div className="chat-date">YOUR FINANCIAL ASSISTANT</div>

          {messages.map((item, index) => (
            <div className={`chat-message ${item.role}`} key={index}>
              {item.role === 'ai' && (
                <div className="chat-ai-icon">✦</div>
              )}
              <div className="chat-bubble">{item.text}</div>
            </div>
          ))}

          {chatLoading && (
            <p className="chat-typing">FinSight is thinking...</p>
          )}

          <div className="suggestions">
            <small>TRY ASKING</small>
            {[
              'How much did I spend this month?',
              'Give me saving tips',
              'Analyze my expenses'
            ].map(question => (
              <button
                key={question}
                onClick={() => setMessage(question)}
              >
                {question} <span>↗</span>
              </button>
            ))}
          </div>
        </div>

        <div className="chat-compose">
          <input
            value={message}
            onChange={event => setMessage(event.target.value)}
            onKeyDown={event => event.key === 'Enter' && sendMessage()}
            placeholder="Ask about your finances..."
          />
          <button onClick={sendMessage} disabled={chatLoading || !message.trim()} aria-label="Send message">
            ➤
          </button>
        </div>

        <p className="chat-disclaimer">
          AI can make mistakes. Verify important financial decisions.
        </p>
      </aside>
      )}

      {globalSearchOpen && (
        <div className="modal-overlay search-overlay" onMouseDown={event => {
          if (event.target === event.currentTarget) setGlobalSearchOpen(false)
        }}>
          <section className="global-search-dialog" role="dialog" aria-modal="true" aria-labelledby="global-search-title">
            <div className="global-search-heading">
              <div>
                <p className="eyebrow">WORKSPACE SEARCH</p>
                <h2 id="global-search-title">Search FinSight</h2>
              </div>
              <button className="icon-button" type="button" aria-label="Close search" onClick={() => setGlobalSearchOpen(false)}>×</button>
            </div>
            <label className="sr-only" htmlFor="global-search-input">Search pages and transactions</label>
            <input
              id="global-search-input"
              className="global-search-input"
              type="search"
              placeholder="Search transactions, categories, or pages…"
              value={globalSearchQuery}
              onChange={event => setGlobalSearchQuery(event.target.value)}
              autoFocus
            />
            <div className="global-search-results">
              {globalSearchPages.length > 0 && (
                <div className="global-search-group">
                  <small>{globalSearchQuery.trim() ? 'PAGES' : 'QUICK LINKS'}</small>
                  {globalSearchPages.map(page => (
                    <button key={page} type="button" className="global-search-row" onClick={() => openGlobalSearchResult(page)}>
                      <span className="search-result-icon">{page === 'Transactions' ? '↔' : page === 'Budget' ? '◷' : page === 'Analytics' ? '◉' : '›'}</span>
                      <span>{page}</span>
                      <span className="search-result-hint">Open page</span>
                    </button>
                  ))}
                </div>
              )}
              {globalSearchTransactions.length > 0 && (
                <div className="global-search-group">
                  <small>TRANSACTIONS</small>
                  {globalSearchTransactions.map(item => (
                    <button key={item.id} type="button" className="global-search-row transaction-search-result" onClick={() => openGlobalSearchResult('Transactions', true)}>
                      <span className="search-result-icon">↔</span>
                      <span className="search-result-copy">
                        <strong>{item.title}</strong>
                        <small>{item.category || 'Uncategorized'} · {item.type} · {item.date}</small>
                      </span>
                      <strong>{CURRENCY(item.amount)}</strong>
                    </button>
                  ))}
                </div>
              )}
              {globalSearchQuery.trim() && !globalSearchPages.length && !globalSearchTransactions.length && (
                <p className="global-search-empty">No matching pages or transactions. Try a different search.</p>
              )}
            </div>
            <p className="global-search-footer">Press Esc or click outside to close</p>
          </section>
        </div>
      )}

      {/* ADD TRANSACTION MODAL */}
      {showTransactionForm && (
        <div className="modal-overlay">
          <form className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-modal-title" onSubmit={handleAddTransaction}>
            <h2 id="transaction-modal-title">Add Transaction</h2>

            <label htmlFor="transaction-type">Transaction Type</label>
            <select
              id="transaction-type"
              value={transactionForm.type}
              onChange={event => setTransactionForm(previous => ({
                ...previous,
                type: event.target.value,
                category: event.target.value === 'income'
                  ? 'Salary'
                  : 'Food & Groceries',
                otherCategory: ''
              }))}
              style={fieldStyle}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>

            <label>Title</label>
            <input
              id="transaction-title"
              required
              maxLength={100}
              placeholder="e.g. Monthly Salary"
              value={transactionForm.title}
              onChange={event => setTransactionForm(previous => ({
                ...previous,
                title: event.target.value
              }))}
              style={fieldStyle}
            />

            <label htmlFor="transaction-amount">Amount (₹)</label>
            <input
              id="transaction-amount"
              required
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter amount"
              value={transactionForm.amount}
              onChange={event => setTransactionForm({
                ...transactionForm,
                amount: event.target.value
              })}
              style={fieldStyle}
            />

            <label htmlFor="transaction-category">Category</label>
            <select
              id="transaction-category"
              value={transactionForm.category}
              onChange={event => setTransactionForm(previous => ({
                ...previous,
                category: event.target.value,
                otherCategory: ''
              }))}
              style={fieldStyle}
            >
              {(transactionForm.type === 'income'
                ? INCOME_CATEGORIES
                : EXPENSE_CATEGORIES
              ).map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            {transactionForm.category === 'Other' && (
              <>
                <label htmlFor="transaction-other-category">Specify Category</label>
                <input
                  id="transaction-other-category"
                  required
                  maxLength={50}
                  placeholder="Enter your category"
                  value={transactionForm.otherCategory}
                  onChange={event => setTransactionForm({
                    ...transactionForm,
                    otherCategory: event.target.value
                  })}
                  style={fieldStyle}
                />
              </>
            )}

            <label htmlFor="transaction-description">Description</label>
            <input
              id="transaction-description"
              maxLength={255}
              placeholder="Optional description"
              value={transactionForm.description}
              onChange={event => setTransactionForm({
                ...transactionForm,
                description: event.target.value
              })}
              style={fieldStyle}
            />

            <button
              type="button"
              className="outline-button category-suggest-button"
              onClick={handleSuggestCategory}
              disabled={suggestingCategory}
            >
              {suggestingCategory ? 'Suggesting…' : 'Suggest category'}
            </button>

            {categorySuggestionMessage && (
              <p className="success-message" role="status">{categorySuggestionMessage}</p>
            )}

            {transactionError && (
              <p className="error-message" role="alert">{transactionError}</p>
            )}

            <div className="modal-actions">
              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Transaction'}
              </button>

              <button
                type="button"
                className="outline-button"
                onClick={() => setShowTransactionForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT BUDGET MODAL */}
      {showBudgetEditor && (
        <div className="modal-overlay">
          <form className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="budget-modal-title" onSubmit={event => { event.preventDefault(); handleBudgetSave() }}>
            <h2 id="budget-modal-title">Update Monthly Budget</h2>
            <label htmlFor="budget-amount">Budget amount (₹)</label>
            <input
              id="budget-amount"
              required
              type="number"
              min="1"
              value={budgetInput}
              onChange={event => setBudgetInput(event.target.value)}
              style={fieldStyle}
            />
            {budgetError && <p className="error-message" role="alert">{budgetError}</p>}
            <div className="modal-actions">
              <button type="submit" className="primary-button" disabled={savingBudget}>
                {savingBudget ? 'Saving…' : 'Save Budget'}
              </button>
              <button
                type="button"
                className="outline-button"
                onClick={() => setShowBudgetEditor(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default App

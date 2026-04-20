import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getBudgetItems, addBudgetItem, deleteBudgetItem, formatMonth } from '@/lib/firestore'
import type { BudgetItem } from '@/types'
import toast from 'react-hot-toast'
import { Plus, Trash2, X, TrendingUp, TrendingDown, DollarSign, ChevronLeft, ChevronRight } from 'lucide-react'
import { format, subMonths, addMonths } from 'date-fns'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const CATEGORIES = ['maintenance', 'cleaning', 'electricity', 'water', 'elevator', 'security', 'other']

const EMPTY_FORM = {
  type: 'expense' as BudgetItem['type'],
  category: 'maintenance',
  description: '',
  amount: '',
  date: format(new Date(), 'yyyy-MM-dd'),
}

export default function BudgetPage() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const isChairman = appUser?.role === 'chairman'

  const [items, setItems] = useState<BudgetItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [currentDate, setCurrentDate] = useState(new Date())
  const currentMonth = formatMonth(currentDate)

  const load = async () => {
    if (!buildingId) return
    setLoading(true)
    const data = await getBudgetItems(buildingId, currentMonth)
    setItems(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [buildingId, currentMonth])

  const income = items.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0)
  const expense = items.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0)
  const balance = income - expense

  // Group expenses by category for chart
  const chartData = CATEGORIES.map(cat => ({
    name: t(`budget.categories.${cat}`),
    amount: items.filter(i => i.type === 'expense' && i.category === cat).reduce((s, i) => s + i.amount, 0),
  })).filter(d => d.amount > 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.description || !form.amount) { toast.error(t('common.required')); return }
    setSubmitting(true)
    try {
      await addBudgetItem(buildingId!, {
        type: form.type,
        category: form.category,
        description: form.description,
        amount: Number(form.amount),
        date: new Date(form.date),
        month: currentMonth,
        addedBy: appUser!.displayName,
      })
      toast.success(t('budget.itemAdded'))
      setShowModal(false)
      setForm(EMPTY_FORM)
      load()
    } catch { toast.error(t('common.error')) }
    finally { setSubmitting(false) }
  }

  const handleDelete = async (id: string) => {
    await deleteBudgetItem(id)
    toast.success(t('budget.itemDeleted'))
    load()
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="page-title">{t('budget.title')}</h1>
        {isChairman && (
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> {t('budget.addItem')}
          </button>
        )}
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-center gap-3">
        <button className="btn-ghost p-2" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
          <ChevronLeft size={16} />
        </button>
        <span className="font-display font-semibold text-surface-900 min-w-[160px] text-center">
          {format(currentDate, 'MMMM yyyy')}
        </span>
        <button className="btn-ghost p-2" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card border border-emerald-100">
          <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-4.5 h-4.5 text-emerald-600" size={18} />
          </div>
          <div className="text-xl font-display font-bold text-emerald-700">₾{income}</div>
          <div className="text-sm text-surface-500">{t('budget.totalIncome')}</div>
        </div>
        <div className="stat-card border border-red-100">
          <div className="w-9 h-9 bg-red-50 rounded-xl flex items-center justify-center">
            <TrendingDown className="w-4.5 h-4.5 text-red-600" size={18} />
          </div>
          <div className="text-xl font-display font-bold text-red-700">₾{expense}</div>
          <div className="text-sm text-surface-500">{t('budget.totalExpense')}</div>
        </div>
        <div className={`stat-card border ${balance >= 0 ? 'border-brand-100' : 'border-red-200'}`}>
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${balance >= 0 ? 'bg-brand-50' : 'bg-red-50'}`}>
            <DollarSign className={`w-4.5 h-4.5 ${balance >= 0 ? 'text-brand-600' : 'text-red-600'}`} size={18} />
          </div>
          <div className={`text-xl font-display font-bold ${balance >= 0 ? 'text-brand-700' : 'text-red-700'}`}>₾{balance}</div>
          <div className="text-sm text-surface-500">{t('budget.balance')}</div>
        </div>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="card p-5">
          <h2 className="section-title mb-4">გასავლის კატეგორიები</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barSize={28}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#888780' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#888780' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e4e4f0', boxShadow: '0 4px 16px rgba(0,0,0,0.08)', fontSize: '12px' }}
                  formatter={(v: any) => [`₾${v}`, 'თანხა']}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={`hsl(${230 + i * 15}, 70%, ${55 + i * 3}%)`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Items list */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-surface-100">
          <h2 className="section-title">ჩანაწერები</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-surface-400">{t('common.noData')}</div>
        ) : (
          <div className="divide-y divide-surface-100">
            {items.map(item => (
              <div key={item.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-50">
                <div className={`w-2 h-8 rounded-full flex-shrink-0 ${item.type === 'income' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-surface-900">{item.description}</div>
                  <div className="text-xs text-surface-500">
                    {t(`budget.categories.${item.category}`)} · {item.addedBy}
                  </div>
                </div>
                <div className={`font-bold font-display ${item.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {item.type === 'income' ? '+' : '-'}₾{item.amount}
                </div>
                <div className="text-xs text-surface-400 hidden sm:block">
                  {format(new Date(item.date as any), 'dd.MM.yy')}
                </div>
                {isChairman && (
                  <button className="btn-ghost p-1.5 hover:text-red-600" onClick={() => handleDelete(item.id)}>
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h3 className="section-title">{t('budget.addItem')}</h3>
              <button className="btn-ghost p-1.5" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="flex gap-2">
                {(['income', 'expense'] as const).map(type => (
                  <button key={type} type="button"
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all ${
                      form.type === type
                        ? type === 'income' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-red-600 text-white border-red-600'
                        : 'border-surface-200 text-surface-600 hover:border-surface-300'
                    }`}
                    onClick={() => setForm({ ...form, type })}
                  >
                    {type === 'income' ? t('budget.income') : t('budget.expense')}
                  </button>
                ))}
              </div>
              <div>
                <label className="label">{t('budget.category')}</label>
                <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{t(`budget.categories.${c}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">{t('budget.description')} *</label>
                <input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="მოკლე აღწერა" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">{t('common.amount')} (₾) *</label>
                  <input type="number" className="input" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} min={0} placeholder="0" />
                </div>
                <div>
                  <label className="label">{t('common.date')}</label>
                  <input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => setShowModal(false)}>{t('common.cancel')}</button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={submitting}>
                  {submitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

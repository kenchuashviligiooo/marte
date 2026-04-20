import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { useBuildingData } from '@/hooks/useBuildingData'
import {
  getPaymentsByMonth, getResidentPayments,
  markPaymentPaid, generateMonthlyPayments, formatMonth
} from '@/lib/firestore'
import type { Payment } from '@/types'
import toast from 'react-hot-toast'
import { CheckCircle, Clock, AlertCircle, Plus, Download, Send, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { format, subMonths, addMonths } from 'date-fns'

export default function PaymentsPage() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const { building } = useBuildingData(buildingId!)
  const isChairman = appUser?.role === 'chairman'

  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [noteModal, setNoteModal] = useState<Payment | null>(null)
  const [note, setNote] = useState('')
  const currentMonth = formatMonth(currentDate)

  const load = async () => {
    setLoading(true)
    if (!buildingId) return
    if (isChairman) {
      const data = await getPaymentsByMonth(buildingId, currentMonth)
      setPayments(data)
    } else {
      const data = await getResidentPayments(appUser!.uid)
      setPayments(data)
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [buildingId, currentMonth])

  const handleMarkPaid = async (payment: Payment) => {
    try {
      await markPaymentPaid(payment.id, note)
      toast.success(t('payments.paid'))
      setNoteModal(null)
      setNote('')
      load()
    } catch {
      toast.error(t('common.error'))
    }
  }

  const handleGenerate = async () => {
    if (!building) return
    try {
      await generateMonthlyPayments(buildingId!, currentMonth, building.monthlyFee)
      toast.success(t('payments.generated'))
      load()
    } catch {
      toast.error(t('common.error'))
    }
  }

  const handleSendReminders = () => {
    const unpaid = payments.filter(p => p.status !== 'paid')
    toast.success(`${unpaid.length} შეხსენება გაიგზავნა`)
  }

  const paidPayments = payments.filter(p => p.status === 'paid')
  const unpaidPayments = payments.filter(p => p.status !== 'paid')
  const totalCollected = paidPayments.reduce((s, p) => s + p.amount, 0)
  const totalPending = unpaidPayments.reduce((s, p) => s + p.amount, 0)

  const statusBadge = (status: Payment['status']) => {
    switch (status) {
      case 'paid': return <span className="badge-green"><CheckCircle size={10} /> {t('payments.paid')}</span>
      case 'overdue': return <span className="badge-red"><AlertCircle size={10} /> {t('payments.overdue')}</span>
      case 'partial': return <span className="badge-yellow"><Clock size={10} /> {t('payments.partial')}</span>
      default: return <span className="badge-red"><Clock size={10} /> {t('payments.unpaid')}</span>
    }
  }

  const displayPayments = isChairman ? payments : payments

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="page-title">{t('payments.title')}</h1>
        {isChairman && (
          <div className="flex gap-2 flex-wrap">
            <button className="btn-secondary text-sm" onClick={handleSendReminders}>
              <Send size={14} /> {t('payments.sendReminders')}
            </button>
            {payments.length === 0 && (
              <button className="btn-primary text-sm" onClick={handleGenerate}>
                <Plus size={14} /> {t('payments.generateMonthly')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Month selector (chairman only) */}
      {isChairman && (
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
      )}

      {/* Stats (chairman) */}
      {isChairman && (
        <div className="grid grid-cols-3 gap-4">
          <div className="stat-card border border-emerald-100">
            <div className="text-xl font-display font-bold text-emerald-700">₾{totalCollected}</div>
            <div className="text-sm text-surface-500">{t('payments.totalCollected')}</div>
            <div className="text-xs text-emerald-600">{paidPayments.length} ჩანაწერი</div>
          </div>
          <div className="stat-card border border-red-100">
            <div className="text-xl font-display font-bold text-red-700">₾{totalPending}</div>
            <div className="text-sm text-surface-500">{t('payments.totalPending')}</div>
            <div className="text-xs text-red-600">{unpaidPayments.length} ჩანაწერი</div>
          </div>
          <div className="stat-card border border-brand-100">
            <div className="text-xl font-display font-bold text-brand-700">
              {payments.length > 0 ? Math.round((paidPayments.length / payments.length) * 100) : 0}%
            </div>
            <div className="text-sm text-surface-500">გადახდის პროცენტი</div>
            <div className="w-full bg-surface-100 rounded-full h-1.5 mt-1">
              <div
                className="bg-brand-500 h-1.5 rounded-full transition-all"
                style={{ width: `${payments.length > 0 ? (paidPayments.length / payments.length) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
        ) : displayPayments.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle className="w-12 h-12 text-surface-300 mx-auto mb-3" />
            <p className="text-surface-500">ჩანაწერები არ არის</p>
            {isChairman && (
              <button className="btn-primary mt-4" onClick={handleGenerate}>
                <Plus size={14} /> {t('payments.generateMonthly')}
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-surface-50 border-b border-surface-200">
                <tr>
                  {isChairman && <th className="table-header text-left px-5 py-3">ბინა / მაცხოვრებელი</th>}
                  {!isChairman && <th className="table-header text-left px-5 py-3">თვე</th>}
                  <th className="table-header text-left px-4 py-3">თანხა</th>
                  <th className="table-header text-left px-4 py-3">სტატუსი</th>
                  <th className="table-header text-left px-4 py-3 hidden md:table-cell">გადახდის თარიღი</th>
                  {isChairman && <th className="table-header text-right px-5 py-3">მოქმედება</th>}
                </tr>
              </thead>
              <tbody>
                {displayPayments.map(p => (
                  <tr key={p.id} className="table-row">
                    {isChairman && (
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-sm text-surface-900">ბინა #{p.apartmentNumber}</div>
                        <div className="text-xs text-surface-500">{p.userName}</div>
                      </td>
                    )}
                    {!isChairman && (
                      <td className="px-5 py-3.5 text-sm text-surface-700">{p.month}</td>
                    )}
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-surface-900">₾{p.amount}</span>
                    </td>
                    <td className="px-4 py-3.5">{statusBadge(p.status)}</td>
                    <td className="px-4 py-3.5 hidden md:table-cell text-sm text-surface-500">
                      {p.paidAt ? format((p.paidAt as any)?.toDate?.() || p.paidAt, 'dd.MM.yyyy') : '—'}
                    </td>
                    {isChairman && (
                      <td className="px-5 py-3.5 text-right">
                        {p.status !== 'paid' && (
                          <button
                            className="btn-primary py-1.5 px-3 text-xs"
                            onClick={() => { setNoteModal(p); setNote('') }}
                          >
                            <CheckCircle size={12} /> {t('payments.markPaid')}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mark paid modal */}
      {noteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-sm p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-surface-900">{t('payments.markPaid')}</h3>
              <button className="btn-ghost p-1.5" onClick={() => setNoteModal(null)}><X size={16} /></button>
            </div>
            <p className="text-sm text-surface-600 mb-4">
              ბინა #{noteModal.apartmentNumber} — {noteModal.userName}<br />
              <span className="font-semibold">₾{noteModal.amount}</span>
            </p>
            <div className="mb-4">
              <label className="label">{t('payments.note')}</label>
              <input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="შენიშვნა (სურვილისამებრ)" />
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setNoteModal(null)}>{t('common.cancel')}</button>
              <button className="btn-primary flex-1 justify-center" onClick={() => handleMarkPaid(noteModal)}>
                <CheckCircle size={14} /> დადასტურება
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

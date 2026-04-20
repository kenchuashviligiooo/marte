import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { useBuildingData } from '@/hooks/useBuildingData'
import {
  getPaymentsByMonth, getBuildingAnnouncements,
  getBuildingResidents, generateMonthlyPayments, formatMonth
} from '@/lib/firestore'
import type { Payment, Announcement, AppUser } from '@/types'
import {
  Users, CreditCard, Megaphone, TrendingUp,
  AlertCircle, CheckCircle, Clock, ArrowRight, Plus
} from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function BuildingDashboard() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const { building } = useBuildingData(buildingId!)
  const isChairman = appUser?.role === 'chairman'

  const [payments, setPayments] = useState<Payment[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [residents, setResidents] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)
  const currentMonth = formatMonth(new Date())
  const base = isChairman ? `/building/${buildingId}` : `/building/${buildingId}/resident`

  useEffect(() => {
    if (!buildingId) return
    Promise.all([
      getPaymentsByMonth(buildingId, currentMonth),
      getBuildingAnnouncements(buildingId),
      isChairman ? getBuildingResidents(buildingId) : Promise.resolve([]),
    ]).then(([p, a, r]) => {
      setPayments(p)
      setAnnouncements(a)
      setResidents(r)
      setLoading(false)
    })
  }, [buildingId])

  const myPayments = isChairman ? payments : payments.filter(p => p.userId === appUser?.uid)
  const paidCount = payments.filter(p => p.status === 'paid').length
  const unpaidCount = payments.filter(p => p.status !== 'paid').length
  const collected = payments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0)
  const pending = payments.filter(p => p.status !== 'paid').reduce((s, p) => s + p.amount, 0)

  const handleGeneratePayments = async () => {
    if (!building) return
    try {
      await generateMonthlyPayments(buildingId!, currentMonth, building.monthlyFee)
      const updated = await getPaymentsByMonth(buildingId!, currentMonth)
      setPayments(updated)
      toast.success(t('payments.generated'))
    } catch {
      toast.error(t('common.error'))
    }
  }

  const myPaymentThisMonth = myPayments[0]

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">{building?.name || t('building.dashboard')}</h1>
        <p className="text-surface-500 text-sm mt-1">{building?.address}</p>
      </div>

      {/* Resident: my payment status */}
      {!isChairman && myPaymentThisMonth && (
        <div className={`rounded-2xl p-5 border flex items-center gap-4 ${
          myPaymentThisMonth.status === 'paid'
            ? 'bg-emerald-50 border-emerald-200'
            : 'bg-red-50 border-red-200'
        }`}>
          {myPaymentThisMonth.status === 'paid'
            ? <CheckCircle className="w-8 h-8 text-emerald-600 flex-shrink-0" />
            : <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
          }
          <div>
            <div className={`font-semibold font-display ${myPaymentThisMonth.status === 'paid' ? 'text-emerald-700' : 'text-red-700'}`}>
              {myPaymentThisMonth.status === 'paid' ? 'გადასახადი გადახდილია ✓' : `გადასახდელი: ₾${myPaymentThisMonth.amount}`}
            </div>
            <div className={`text-sm mt-0.5 ${myPaymentThisMonth.status === 'paid' ? 'text-emerald-600' : 'text-red-600'}`}>
              {currentMonth.replace('-', ' წელი, ')} — ბინა #{appUser?.apartmentNumber}
            </div>
          </div>
        </div>
      )}

      {/* Chairman stats */}
      {isChairman && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: t('residents.totalResidents'), value: residents.length, icon: Users, color: 'text-brand-600', bg: 'bg-brand-50', border: 'border-brand-100' },
            { label: t('payments.totalCollected'), value: `₾${collected}`, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
            { label: t('payments.totalPending'), value: `₾${pending}`, icon: CreditCard, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
            { label: 'შეტყობინებები', value: announcements.length, icon: Megaphone, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100' },
          ].map((stat, i) => (
            <div key={i} className={`stat-card border ${stat.border}`}>
              <div className={`w-9 h-9 ${stat.bg} rounded-xl flex items-center justify-center`}>
                <stat.icon className={`w-4.5 h-4.5 ${stat.color}`} size={18} />
              </div>
              <div className="text-2xl font-display font-bold">{loading ? '—' : stat.value}</div>
              <div className="text-sm text-surface-500">{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Payments overview (chairman) */}
        {isChairman && (
          <div className="card">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h2 className="section-title">{currentMonth} — გადასახადები</h2>
              <div className="flex gap-2">
                {payments.length === 0 && (
                  <button className="btn-secondary text-xs py-1.5 px-3" onClick={handleGeneratePayments}>
                    <Plus size={12} /> შექმნა
                  </button>
                )}
                <Link to={`${base}/payments`} className="btn-ghost text-brand-600 text-xs">
                  ყველა <ArrowRight size={12} />
                </Link>
              </div>
            </div>
            <div className="p-5 space-y-3">
              <div className="flex gap-3">
                <div className="flex-1 bg-emerald-50 rounded-xl p-4 text-center border border-emerald-100">
                  <div className="text-xl font-display font-bold text-emerald-700">{paidCount}</div>
                  <div className="text-xs text-emerald-600 mt-0.5">{t('payments.paid')}</div>
                </div>
                <div className="flex-1 bg-red-50 rounded-xl p-4 text-center border border-red-100">
                  <div className="text-xl font-display font-bold text-red-700">{unpaidCount}</div>
                  <div className="text-xs text-red-600 mt-0.5">{t('payments.unpaid')}</div>
                </div>
              </div>
              {/* Mini list */}
              <div className="space-y-1.5 mt-2">
                {payments.slice(0, 5).map(p => (
                  <div key={p.id} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-surface-50">
                    <span className="text-sm text-surface-700">{p.apartmentNumber && `#${p.apartmentNumber}`} {p.userName}</span>
                    <span className={`text-xs font-medium ${p.status === 'paid' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {p.status === 'paid' ? '✓ გადახდილია' : `₾${p.amount}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Announcements */}
        <div className="card">
          <div className="flex items-center justify-between p-5 border-b border-surface-100">
            <h2 className="section-title">{t('announcements.title')}</h2>
            <div className="flex gap-2">
              {isChairman && (
                <Link to={`${base}/announcements`} className="btn-ghost text-brand-600 text-xs">
                  <Plus size={12} /> ახალი
                </Link>
              )}
              <Link to={`${base}/announcements`} className="btn-ghost text-brand-600 text-xs">
                ყველა <ArrowRight size={12} />
              </Link>
            </div>
          </div>
          <div className="divide-y divide-surface-100">
            {loading ? (
              <div className="p-6 text-center text-surface-400">{t('common.loading')}</div>
            ) : announcements.length === 0 ? (
              <div className="p-8 text-center text-surface-400">{t('announcements.noAnnouncements')}</div>
            ) : announcements.slice(0, 5).map(a => (
              <div key={a.id} className="px-5 py-3.5">
                <div className="flex items-start gap-2">
                  <div className={`mt-0.5 flex-shrink-0 w-2 h-2 rounded-full ${
                    a.priority === 'urgent' ? 'bg-red-500' :
                    a.priority === 'important' ? 'bg-amber-500' : 'bg-brand-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-surface-900 text-sm truncate">{a.title}</div>
                    <div className="text-xs text-surface-500 mt-0.5 line-clamp-1">{a.content}</div>
                    <div className="flex items-center gap-1 mt-1">
                      <Clock size={10} className="text-surface-400" />
                      <span className="text-xs text-surface-400">
                        {a.createdAt instanceof Date ? format(a.createdAt, 'dd.MM.yyyy') : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

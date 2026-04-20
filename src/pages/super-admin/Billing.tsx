import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { getAllBuildings, updateSubscriptionStatus } from '@/lib/firestore'
import type { Building } from '@/types'
import { CreditCard, CheckCircle, XCircle, AlertCircle, Send, Power, PowerOff } from 'lucide-react'
import { format, addDays } from 'date-fns'

export default function BillingPage() {
  const { t } = useTranslation()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const data = await getAllBuildings()
    setBuildings(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleToggle = async (b: Building) => {
    const newStatus = b.isActive ? 'suspended' : 'active'
    await updateSubscriptionStatus(b.id, newStatus)
    toast.success(b.isActive ? 'კორპუსი გათიშულია' : 'კორპუსი გააქტიურდა')
    load()
  }

  const handleSendReminder = (b: Building) => {
    // In production: call Cloud Function to send email
    toast.success(`შეხსენება გაიგზავნა: ${b.chairmanEmail}`)
  }

  const activeCount = buildings.filter(b => b.isActive).length
  const suspendedCount = buildings.filter(b => !b.isActive).length
  const revenue = activeCount * 50

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">{t('superAdmin.billing')}</h1>
        <p className="text-surface-500 text-sm mt-1">კორპუსების სააბონემენტო მართვა</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="stat-card border border-emerald-100">
          <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-display font-bold">{activeCount}</div>
          <div className="text-sm text-surface-500">აქტიური კორპუსი</div>
        </div>
        <div className="stat-card border border-red-100">
          <div className="w-9 h-9 bg-red-50 rounded-xl flex items-center justify-center">
            <XCircle className="w-5 h-5 text-red-600" />
          </div>
          <div className="text-2xl font-display font-bold">{suspendedCount}</div>
          <div className="text-sm text-surface-500">გათიშული</div>
        </div>
        <div className="stat-card border border-brand-100">
          <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-brand-600" />
          </div>
          <div className="text-2xl font-display font-bold">₾{revenue}</div>
          <div className="text-sm text-surface-500">თვიური შემოსავალი</div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="p-5 border-b border-surface-100">
          <h2 className="section-title">სააბონემენტო სტატუსი</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
        ) : (
          <div className="divide-y divide-surface-100">
            {buildings.map(b => (
              <div key={b.id} className="flex items-center gap-4 px-5 py-4 hover:bg-surface-50">
                <div className="w-9 h-9 marte-gradient rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {b.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-surface-900 text-sm">{b.name}</div>
                  <div className="text-xs text-surface-500">{b.chairmanEmail}</div>
                </div>
                <div className="hidden md:block text-sm text-surface-600">₾50/თვე</div>
                <div className="hidden md:block text-xs text-surface-400">
                  შემდეგი: {format(addDays(new Date(), 30), 'dd.MM.yyyy')}
                </div>
                <div>
                  {b.isActive
                    ? <span className="badge-green"><CheckCircle size={10} /> {t('common.active')}</span>
                    : <span className="badge-red"><XCircle size={10} /> გათიშული</span>
                  }
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn-ghost p-1.5 text-xs" onClick={() => handleSendReminder(b)} title="შეხსენების გაგზავნა">
                    <Send size={13} />
                  </button>
                  <button
                    className={`btn-ghost p-1.5 ${b.isActive ? 'hover:text-red-600' : 'hover:text-emerald-600'}`}
                    onClick={() => handleToggle(b)}
                  >
                    {b.isActive ? <PowerOff size={13} /> : <Power size={13} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

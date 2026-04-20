import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { getAllBuildings } from '@/lib/firestore'
import type { Building } from '@/types'
import {
  Building2, Users, TrendingUp, Activity,
  ArrowRight, CheckCircle, XCircle, AlertCircle
} from 'lucide-react'

export default function SuperAdminDashboard() {
  const { t } = useTranslation()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAllBuildings().then(b => { setBuildings(b); setLoading(false) })
  }, [])

  const activeCount = buildings.filter(b => b.isActive).length
  const totalResidents = buildings.reduce((sum, b) => sum + b.totalApartments, 0)
  const monthlyRevenue = buildings.filter(b => b.isActive).reduce((sum, b) => sum + 50, 0)

  const stats = [
    {
      label: t('superAdmin.totalBuildings'),
      value: buildings.length,
      icon: Building2,
      color: 'text-brand-600',
      bg: 'bg-brand-50',
      border: 'border-brand-100',
    },
    {
      label: t('superAdmin.activeBuildings'),
      value: activeCount,
      icon: Activity,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
    },
    {
      label: t('superAdmin.totalResidents'),
      value: totalResidents,
      icon: Users,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      border: 'border-violet-100',
    },
    {
      label: t('superAdmin.monthlyRevenue'),
      value: `₾${monthlyRevenue}`,
      icon: TrendingUp,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">{t('superAdmin.dashboard')}</h1>
          <p className="text-surface-500 text-sm mt-1">{t('superAdmin.managePlatform')}</p>
        </div>
        <Link to="/super-admin/buildings" className="btn-primary">
          <Building2 size={16} />
          {t('superAdmin.addBuilding')}
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className={`stat-card border ${stat.border} animate-slide-up`} style={{ animationDelay: `${i * 60}ms` }}>
            <div className={`w-10 h-10 ${stat.bg} rounded-xl flex items-center justify-center`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div className="text-2xl font-display font-bold text-surface-900">{loading ? '—' : stat.value}</div>
            <div className="text-sm text-surface-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Buildings list */}
      <div className="card">
        <div className="flex items-center justify-between p-5 border-b border-surface-100">
          <h2 className="section-title">{t('superAdmin.buildings')}</h2>
          <Link to="/super-admin/buildings" className="btn-ghost text-brand-600 hover:text-brand-700">
            {t('common.all')} <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
        ) : buildings.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="w-12 h-12 text-surface-300 mx-auto mb-3" />
            <p className="text-surface-500">{t('common.noData')}</p>
            <Link to="/super-admin/buildings" className="btn-primary mt-4 inline-flex">
              {t('superAdmin.addBuilding')}
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-surface-100">
            {buildings.slice(0, 8).map(building => (
              <div key={building.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-50 transition-colors">
                <div className="w-9 h-9 marte-gradient rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {building.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-surface-900 text-sm truncate">{building.name}</div>
                  <div className="text-xs text-surface-500 truncate">{building.address}</div>
                </div>
                <div className="text-xs text-surface-500 hidden sm:block">{building.totalApartments} ბინა</div>
                <div>
                  {building.isActive ? (
                    <span className="badge-green">
                      <CheckCircle size={10} /> {t('common.active')}
                    </span>
                  ) : (
                    <span className="badge-red">
                      <XCircle size={10} /> {t('superAdmin.suspended')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

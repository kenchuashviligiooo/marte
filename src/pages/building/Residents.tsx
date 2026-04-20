import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getBuildingResidents, createResident, updateResident, toggleResidentStatus, generatePassword } from '@/lib/firestore'
import type { AppUser } from '@/types'
import toast from 'react-hot-toast'
import { Plus, Edit2, User, X, Eye, EyeOff, CheckCircle, XCircle, Search, Phone, Mail } from 'lucide-react'

const EMPTY_FORM = { displayName: '', email: '', password: '', apartmentNumber: '', phone: '' }

export default function ResidentsPage() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()

  const [residents, setResidents] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editResident, setEditResident] = useState<AppUser | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    if (!buildingId) return
    const data = await getBuildingResidents(buildingId)
    setResidents(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [buildingId])

  const openAdd = () => {
    setEditResident(null)
    setForm({ ...EMPTY_FORM, password: generatePassword() })
    setShowModal(true)
  }

  const openEdit = (r: AppUser) => {
    setEditResident(r)
    setForm({ displayName: r.displayName, email: r.email, password: '', apartmentNumber: r.apartmentNumber || '', phone: r.phone || '' })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.displayName || !form.email || !form.apartmentNumber) { toast.error(t('common.required')); return }
    setSubmitting(true)
    try {
      if (editResident) {
        await updateResident(editResident.uid, {
          displayName: form.displayName,
          apartmentNumber: form.apartmentNumber,
          phone: form.phone,
        })
        toast.success(t('residents.residentUpdated'))
      } else {
        if (!form.password) { toast.error('პაროლი სავალდებულოა'); setSubmitting(false); return }
        await createResident(buildingId!, {
          displayName: form.displayName,
          email: form.email,
          password: form.password,
          apartmentNumber: form.apartmentNumber,
          phone: form.phone,
        })
        toast.success(t('residents.residentAdded'))
      }
      setShowModal(false)
      load()
    } catch (err: any) {
      toast.error(err.message || t('common.error'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggle = async (r: AppUser) => {
    await toggleResidentStatus(r.uid, !r.isActive)
    toast.success(r.isActive ? 'დეაქტივირებულია' : 'გააქტიურდა')
    load()
  }

  const filtered = residents.filter(r =>
    r.displayName.toLowerCase().includes(search.toLowerCase()) ||
    r.email.toLowerCase().includes(search.toLowerCase()) ||
    (r.apartmentNumber || '').includes(search)
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">{t('residents.title')}</h1>
          <p className="text-surface-500 text-sm mt-1">{residents.length} {t('residents.totalResidents').toLowerCase()}</p>
        </div>
        <button className="btn-primary" onClick={openAdd}>
          <Plus size={16} /> {t('residents.addResident')}
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
        <input className="input pl-9" placeholder="სახელი, ელ.ფოსტა, ბინის ნომერი..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full card p-12 text-center">
              <User className="w-12 h-12 text-surface-300 mx-auto mb-3" />
              <p className="text-surface-500">{t('common.noData')}</p>
            </div>
          ) : filtered.map(r => (
            <div key={r.uid} className={`card p-5 transition-all hover:shadow-card-hover ${!r.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 marte-gradient rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0">
                    {r.displayName[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold text-surface-900 text-sm font-display">{r.displayName}</div>
                    <div className="text-xs text-surface-500">ბინა #{r.apartmentNumber}</div>
                  </div>
                </div>
                <div>
                  {r.isActive
                    ? <span className="badge-green"><CheckCircle size={9} /> {t('common.active')}</span>
                    : <span className="badge-red"><XCircle size={9} /> {t('common.inactive')}</span>
                  }
                </div>
              </div>
              <div className="mt-3 space-y-1">
                <div className="flex items-center gap-2 text-xs text-surface-500">
                  <Mail size={11} /> {r.email}
                </div>
                {r.phone && (
                  <div className="flex items-center gap-2 text-xs text-surface-500">
                    <Phone size={11} /> {r.phone}
                  </div>
                )}
              </div>
              <div className="flex gap-2 mt-4 pt-3 border-t border-surface-100">
                <button className="btn-ghost text-xs flex-1 justify-center" onClick={() => openEdit(r)}>
                  <Edit2 size={12} /> {t('common.edit')}
                </button>
                <button
                  className={`btn-ghost text-xs flex-1 justify-center ${r.isActive ? 'hover:text-red-600' : 'hover:text-emerald-600'}`}
                  onClick={() => handleToggle(r)}
                >
                  {r.isActive ? <XCircle size={12} /> : <CheckCircle size={12} />}
                  {r.isActive ? t('residents.deactivateResident') : t('residents.activateResident')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h3 className="section-title">{editResident ? t('residents.editResident') : t('residents.addResident')}</h3>
              <button className="btn-ghost p-1.5" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="label">სახელი, გვარი *</label>
                <input className="input" value={form.displayName} onChange={e => setForm({ ...form, displayName: e.target.value })} placeholder="გიორგი გელაშვილი" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">{t('residents.apartment')} *</label>
                  <input className="input" value={form.apartmentNumber} onChange={e => setForm({ ...form, apartmentNumber: e.target.value })} placeholder="14" />
                </div>
                <div>
                  <label className="label">{t('common.phone')}</label>
                  <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+995 5..." />
                </div>
              </div>
              {!editResident && (
                <>
                  <div>
                    <label className="label">{t('common.email')} *</label>
                    <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="resident@example.com" />
                  </div>
                  <div>
                    <label className="label">{t('residents.password')} *</label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        className="input pr-20"
                        value={form.password}
                        onChange={e => setForm({ ...form, password: e.target.value })}
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                        <button type="button" className="p-1 text-surface-400 hover:text-surface-600" onClick={() => setShowPass(!showPass)}>
                          {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button type="button" className="text-xs text-brand-600 hover:text-brand-700 px-1 font-medium"
                          onClick={() => setForm({ ...form, password: generatePassword() })}>
                          Gen
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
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

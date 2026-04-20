import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import {
  getAllBuildings, createBuilding, updateBuilding,
  deleteBuilding, toggleBuildingStatus, createChairman, generatePassword
} from '@/lib/firestore'
import type { Building } from '@/types'
import {
  Plus, Search, Edit2, Trash2, Power, PowerOff,
  Building2, ChevronDown, X, Eye, EyeOff, CheckCircle, XCircle
} from 'lucide-react'

const EMPTY_FORM = {
  name: '', address: '', city: 'თბილისი', totalApartments: 50,
  monthlyFee: 80, chairmanName: '', chairmanEmail: '',
  chairmanPhone: '', chairmanPassword: '',
}

export default function BuildingsPage() {
  const { t } = useTranslation()
  const [buildings, setBuildings] = useState<Building[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editBuilding, setEditBuilding] = useState<Building | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    const data = await getAllBuildings()
    setBuildings(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const openAdd = () => {
    setEditBuilding(null)
    setForm({ ...EMPTY_FORM, chairmanPassword: generatePassword() })
    setShowModal(true)
  }

  const openEdit = (b: Building) => {
    setEditBuilding(b)
    setForm({
      name: b.name, address: b.address, city: b.city,
      totalApartments: b.totalApartments, monthlyFee: b.monthlyFee,
      chairmanName: b.chairmanName, chairmanEmail: b.chairmanEmail,
      chairmanPhone: b.chairmanPhone, chairmanPassword: '',
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.address || !form.chairmanEmail) {
      toast.error(t('common.required'))
      return
    }
    setSubmitting(true)
    try {
      if (editBuilding) {
        await updateBuilding(editBuilding.id, {
          name: form.name, address: form.address, city: form.city,
          totalApartments: Number(form.totalApartments), monthlyFee: Number(form.monthlyFee),
          chairmanName: form.chairmanName, chairmanEmail: form.chairmanEmail,
          chairmanPhone: form.chairmanPhone,
        })
        toast.success(t('superAdmin.buildingUpdated'))
      } else {
        if (!form.chairmanPassword) { toast.error('პაროლი სავალდებულოა'); setSubmitting(false); return }
        const buildingId = await createBuilding({
          name: form.name, address: form.address, city: form.city,
          totalApartments: Number(form.totalApartments), monthlyFee: Number(form.monthlyFee),
          chairmanName: form.chairmanName, chairmanEmail: form.chairmanEmail,
          chairmanPhone: form.chairmanPhone, chairmanId: '',
          isActive: true,
        })
        await createChairman(buildingId, {
          displayName: form.chairmanName,
          email: form.chairmanEmail,
          password: form.chairmanPassword,
          phone: form.chairmanPhone,
        })
        toast.success(t('superAdmin.buildingAdded'))
      }
      setShowModal(false)
      load()
    } catch (err: any) {
      toast.error(err.message || t('common.error'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteBuilding(id)
      toast.success(t('superAdmin.buildingDeleted'))
      setDeleteConfirm(null)
      load()
    } catch {
      toast.error(t('common.error'))
    }
  }

  const handleToggle = async (b: Building) => {
    await toggleBuildingStatus(b.id, !b.isActive)
    toast.success(b.isActive ? t('superAdmin.suspended') : t('common.active'))
    load()
  }

  const filtered = buildings.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.address.toLowerCase().includes(search.toLowerCase()) ||
    b.chairmanName.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="page-title">{t('superAdmin.buildings')}</h1>
        <button className="btn-primary" onClick={openAdd}>
          <Plus size={16} /> {t('superAdmin.addBuilding')}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
        <input
          className="input pl-9"
          placeholder={t('common.search')}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="w-12 h-12 text-surface-300 mx-auto mb-3" />
            <p className="text-surface-500">{t('common.noData')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-surface-50 border-b border-surface-200">
                <tr>
                  <th className="table-header text-left px-5 py-3">კორპუსი</th>
                  <th className="table-header text-left px-4 py-3 hidden md:table-cell">თავჯდომარე</th>
                  <th className="table-header text-left px-4 py-3 hidden lg:table-cell">ბინები</th>
                  <th className="table-header text-left px-4 py-3 hidden lg:table-cell">გადასახადი</th>
                  <th className="table-header text-left px-4 py-3">სტატუსი</th>
                  <th className="table-header text-right px-5 py-3">მოქმედება</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(b => (
                  <tr key={b.id} className="table-row">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 marte-gradient rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {b.name[0]}
                        </div>
                        <div>
                          <div className="font-medium text-surface-900 text-sm">{b.name}</div>
                          <div className="text-xs text-surface-500">{b.address}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <div className="text-sm text-surface-700">{b.chairmanName}</div>
                      <div className="text-xs text-surface-400">{b.chairmanEmail}</div>
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      <span className="text-sm text-surface-700">{b.totalApartments}</span>
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      <span className="text-sm text-surface-700">₾{b.monthlyFee}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      {b.isActive
                        ? <span className="badge-green"><CheckCircle size={10} /> {t('common.active')}</span>
                        : <span className="badge-red"><XCircle size={10} /> გათიშული</span>
                      }
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="btn-ghost p-1.5" onClick={() => openEdit(b)} title="რედაქტირება">
                          <Edit2 size={14} />
                        </button>
                        <button
                          className={`btn-ghost p-1.5 ${b.isActive ? 'hover:text-red-600' : 'hover:text-emerald-600'}`}
                          onClick={() => handleToggle(b)}
                          title={b.isActive ? 'გათიშვა' : 'გააქტიურება'}
                        >
                          {b.isActive ? <PowerOff size={14} /> : <Power size={14} />}
                        </button>
                        <button className="btn-ghost p-1.5 hover:text-red-600" onClick={() => setDeleteConfirm(b.id)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h3 className="section-title">
                {editBuilding ? t('superAdmin.buildingUpdated').replace('განახლება', 'რედაქტირება') : t('superAdmin.addBuilding')}
              </h3>
              <button className="btn-ghost p-1.5" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label">{t('superAdmin.buildingName')} *</label>
                  <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="კორპუსი №5" />
                </div>
                <div className="col-span-2">
                  <label className="label">{t('superAdmin.buildingAddress')} *</label>
                  <input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="რუსთაველის გამზ. 15" />
                </div>
                <div>
                  <label className="label">{t('superAdmin.buildingCity')}</label>
                  <input className="input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} />
                </div>
                <div>
                  <label className="label">{t('superAdmin.totalApartments')}</label>
                  <input type="number" className="input" value={form.totalApartments} onChange={e => setForm({ ...form, totalApartments: +e.target.value })} min={1} />
                </div>
                <div className="col-span-2">
                  <label className="label">{t('superAdmin.monthlyFee')}</label>
                  <input type="number" className="input" value={form.monthlyFee} onChange={e => setForm({ ...form, monthlyFee: +e.target.value })} min={0} />
                </div>
              </div>

              <div className="border-t border-surface-100 pt-4">
                <div className="text-sm font-semibold text-surface-700 mb-3 font-display">{t('superAdmin.chairmanInfo')}</div>
                <div className="space-y-3">
                  <div>
                    <label className="label">{t('superAdmin.chairmanName')} *</label>
                    <input className="input" value={form.chairmanName} onChange={e => setForm({ ...form, chairmanName: e.target.value })} placeholder="გიორგი გიგაური" />
                  </div>
                  <div>
                    <label className="label">{t('superAdmin.chairmanEmail')} *</label>
                    <input type="email" className="input" value={form.chairmanEmail} onChange={e => setForm({ ...form, chairmanEmail: e.target.value })} placeholder="chairman@example.com" />
                  </div>
                  <div>
                    <label className="label">{t('superAdmin.chairmanPhone')}</label>
                    <input className="input" value={form.chairmanPhone} onChange={e => setForm({ ...form, chairmanPhone: e.target.value })} placeholder="+995 5XX XXX XXX" />
                  </div>
                  {!editBuilding && (
                    <div>
                      <label className="label">{t('residents.password')} *</label>
                      <div className="relative">
                        <input
                          type={showPass ? 'text' : 'password'}
                          className="input pr-20"
                          value={form.chairmanPassword}
                          onChange={e => setForm({ ...form, chairmanPassword: e.target.value })}
                        />
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                          <button type="button" className="p-1 text-surface-400 hover:text-surface-600" onClick={() => setShowPass(!showPass)}>
                            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button type="button" className="text-xs text-brand-600 hover:text-brand-700 px-1 font-medium" onClick={() => setForm({ ...form, chairmanPassword: generatePassword() })}>
                            Gen
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => setShowModal(false)}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={submitting}>
                  {submitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-sm p-6 animate-slide-up">
            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-center font-display font-bold text-surface-900 mb-2">კორპუსის წაშლა</h3>
            <p className="text-center text-surface-500 text-sm mb-6">ეს მოქმედება შეუქცევადია. ყველა მონაცემი წაიშლება.</p>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setDeleteConfirm(null)}>{t('common.cancel')}</button>
              <button className="btn-danger flex-1 justify-center" onClick={() => handleDelete(deleteConfirm)}>{t('common.delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

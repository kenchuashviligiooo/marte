import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { useBuildingData } from '@/hooks/useBuildingData'
import { updateBuilding } from '@/lib/firestore'
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import toast from 'react-hot-toast'
import { Save, Lock, Building2 } from 'lucide-react'

export default function BuildingSettings() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const { building } = useBuildingData(buildingId!)
  const isChairman = appUser?.role === 'chairman'

  const [buildingForm, setBuildingForm] = useState({ name: building?.name || '', address: building?.address || '', bankAccount: building?.bankAccount || '', description: building?.description || '' })
  const [passForm, setPassForm] = useState({ current: '', newPass: '', confirm: '' })
  const [savingBuilding, setSavingBuilding] = useState(false)
  const [savingPass, setSavingPass] = useState(false)

  const handleSaveBuilding = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!buildingId) return
    setSavingBuilding(true)
    try {
      await updateBuilding(buildingId, buildingForm)
      toast.success(t('superAdmin.buildingUpdated'))
    } catch { toast.error(t('common.error')) }
    finally { setSavingBuilding(false) }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passForm.newPass !== passForm.confirm) { toast.error('პაროლები არ ემთხვევა'); return }
    if (passForm.newPass.length < 6) { toast.error('პაროლი მინიმუმ 6 სიმბოლო'); return }
    setSavingPass(true)
    try {
      const user = auth.currentUser!
      const cred = EmailAuthProvider.credential(user.email!, passForm.current)
      await reauthenticateWithCredential(user, cred)
      await updatePassword(user, passForm.newPass)
      toast.success('პაროლი შეიცვალა')
      setPassForm({ current: '', newPass: '', confirm: '' })
    } catch { toast.error('მიმდინარე პაროლი არასწორია') }
    finally { setSavingPass(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <h1 className="page-title">{t('building.settings')}</h1>

      {/* Building info (chairman only) */}
      {isChairman && (
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center">
              <Building2 className="w-4.5 h-4.5 text-brand-600" size={18} />
            </div>
            <h2 className="section-title">კორპუსის ინფორმაცია</h2>
          </div>
          <form onSubmit={handleSaveBuilding} className="space-y-4">
            <div>
              <label className="label">კორპუსის სახელი</label>
              <input className="input" value={buildingForm.name} onChange={e => setBuildingForm({ ...buildingForm, name: e.target.value })} />
            </div>
            <div>
              <label className="label">მისამართი</label>
              <input className="input" value={buildingForm.address} onChange={e => setBuildingForm({ ...buildingForm, address: e.target.value })} />
            </div>
            <div>
              <label className="label">საბანკო ანგარიში</label>
              <input className="input" value={buildingForm.bankAccount} onChange={e => setBuildingForm({ ...buildingForm, bankAccount: e.target.value })} placeholder="GE..." />
            </div>
            <div>
              <label className="label">კორპუსის აღწერა</label>
              <textarea className="input min-h-[80px] resize-none" value={buildingForm.description} onChange={e => setBuildingForm({ ...buildingForm, description: e.target.value })} />
            </div>
            <button type="submit" className="btn-primary" disabled={savingBuilding}>
              {savingBuilding ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Save size={14} /> {t('common.save')}</>}
            </button>
          </form>
        </div>
      )}

      {/* Change password */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 bg-surface-100 rounded-xl flex items-center justify-center">
            <Lock className="w-4.5 h-4.5 text-surface-600" size={18} />
          </div>
          <h2 className="section-title">პაროლის შეცვლა</h2>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="label">მიმდინარე პაროლი</label>
            <input type="password" className="input" value={passForm.current} onChange={e => setPassForm({ ...passForm, current: e.target.value })} />
          </div>
          <div>
            <label className="label">ახალი პაროლი</label>
            <input type="password" className="input" value={passForm.newPass} onChange={e => setPassForm({ ...passForm, newPass: e.target.value })} />
          </div>
          <div>
            <label className="label">გაიმეორეთ პაროლი</label>
            <input type="password" className="input" value={passForm.confirm} onChange={e => setPassForm({ ...passForm, confirm: e.target.value })} />
          </div>
          <button type="submit" className="btn-secondary" disabled={savingPass}>
            {savingPass ? <div className="w-4 h-4 border-2 border-surface-500 border-t-transparent rounded-full animate-spin" /> : <><Lock size={14} /> პაროლის შეცვლა</>}
          </button>
        </form>
      </div>
    </div>
  )
}

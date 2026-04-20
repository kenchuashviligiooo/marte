import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { useAuth } from '@/hooks/useAuth'
import toast from 'react-hot-toast'
import { Lock, User, Save } from 'lucide-react'

export default function SuperAdminSettings() {
  const { t } = useTranslation()
  const { appUser } = useAuth()
  const [passForm, setPassForm] = useState({ current: '', newPass: '', confirm: '' })
  const [saving, setSaving] = useState(false)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passForm.newPass !== passForm.confirm) { toast.error('პაროლები არ ემთხვევა'); return }
    if (passForm.newPass.length < 6) { toast.error('პაროლი მინიმუმ 6 სიმბოლო'); return }
    setSaving(true)
    try {
      const user = auth.currentUser!
      const cred = EmailAuthProvider.credential(user.email!, passForm.current)
      await reauthenticateWithCredential(user, cred)
      await updatePassword(user, passForm.newPass)
      toast.success('პაროლი შეიცვალა')
      setPassForm({ current: '', newPass: '', confirm: '' })
    } catch { toast.error('მიმდინარე პაროლი არასწორია') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <h1 className="page-title">{t('superAdmin.settings')}</h1>

      {/* Profile info */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 bg-brand-50 rounded-xl flex items-center justify-center">
            <User className="w-4.5 h-4.5 text-brand-600" size={18} />
          </div>
          <h2 className="section-title">პროფილი</h2>
        </div>
        <div className="space-y-3">
          <div>
            <label className="label">სახელი</label>
            <input className="input bg-surface-50" value={appUser?.displayName || ''} disabled />
          </div>
          <div>
            <label className="label">ელ.ფოსტა</label>
            <input className="input bg-surface-50" value={appUser?.email || ''} disabled />
          </div>
          <div>
            <label className="label">როლი</label>
            <input className="input bg-surface-50" value="Super Administrator" disabled />
          </div>
        </div>
      </div>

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
          <button type="submit" className="btn-secondary" disabled={saving}>
            {saving ? <div className="w-4 h-4 border-2 border-surface-500 border-t-transparent rounded-full animate-spin" /> : <><Lock size={14} /> პაროლის შეცვლა</>}
          </button>
        </form>
      </div>

      {/* Platform info */}
      <div className="card p-6 border-brand-100 bg-brand-50/30">
        <p className="text-sm text-brand-800 font-medium font-display">Marte Platform v1.0</p>
        <p className="text-xs text-brand-600 mt-1">Firebase · React · Tailwind CSS</p>
        <p className="text-xs text-surface-500 mt-2">
          Firebase Console → Project Settings-ში შეგიძლია მართო Authentication, Firestore Rules და Cloud Functions.
        </p>
      </div>
    </div>
  )
}

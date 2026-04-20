import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import toast from 'react-hot-toast'
import { Eye, EyeOff, Building2, Mail, Lock } from 'lucide-react'

export default function LoginPage() {
  const { t } = useTranslation()
  const { user, appUser, loading, login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [forgotMode, setForgotMode] = useState(false)
  const { resetPassword } = useAuth()

  if (loading) return (
    <div className="min-h-screen animated-bg flex items-center justify-center">
      <div className="flex items-center gap-3 text-brand-600">
        <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <span className="font-display font-semibold">{t('common.loading')}</span>
      </div>
    </div>
  )

  if (user && appUser) {
    if (appUser.role === 'superAdmin') return <Navigate to="/super-admin" replace />
    if (appUser.role === 'chairman') return <Navigate to={`/building/${appUser.buildingId}`} replace />
    if (appUser.role === 'resident') return <Navigate to={`/building/${appUser.buildingId}/resident`} replace />
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error(t('auth.emailRequired'))
      return
    }
    setSubmitting(true)
    try {
      await login(email, password)
      toast.success(t('auth.loginSuccess'))
    } catch (err: any) {
      if (err.message === 'ACCOUNT_DISABLED') {
        toast.error(t('auth.accountDisabled'))
      } else {
        toast.error(t('auth.loginError'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) { toast.error(t('auth.emailRequired')); return }
    setSubmitting(true)
    try {
      await resetPassword(email)
      toast.success(t('auth.resetSent'))
      setForgotMode(false)
    } catch {
      toast.error(t('common.error'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen animated-bg flex items-center justify-center p-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-brand-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-brand-300/20 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative animate-slide-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 marte-gradient rounded-2xl shadow-glow mb-4">
            <Building2 className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-display font-bold marte-gradient-text">Marte</h1>
          <p className="text-surface-500 text-sm mt-1">{t('common.tagline')}</p>
        </div>

        {/* Card */}
        <div className="card p-8">
          <div className="mb-6">
            <h2 className="text-xl font-display font-bold text-surface-900">
              {forgotMode ? t('auth.resetPassword') : t('auth.welcomeBack')}
            </h2>
            <p className="text-surface-500 text-sm mt-1">
              {forgotMode ? 'შეიყვანეთ თქვენი ელ.ფოსტა' : t('auth.loginSubtitle')}
            </p>
          </div>

          <form onSubmit={forgotMode ? handleReset : handleLogin} className="space-y-4">
            <div>
              <label className="label">{t('auth.email')}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                <input
                  type="email"
                  className="input pl-10"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="email"
                  disabled={submitting}
                />
              </div>
            </div>

            {!forgotMode && (
              <div>
                <label className="label">{t('auth.password')}</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="input pl-10 pr-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="current-password"
                    disabled={submitting}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                    onClick={() => setShowPass(!showPass)}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary w-full justify-center py-3"
              disabled={submitting}
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : forgotMode ? t('common.submit') : t('auth.loginButton')}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              className="text-sm text-brand-600 hover:text-brand-700 font-medium"
              onClick={() => setForgotMode(!forgotMode)}
            >
              {forgotMode ? '← ' + t('auth.login') : t('auth.forgotPassword')}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-surface-400 mt-6">
          © {new Date().getFullYear()} Marte · Powered by Georgia
        </p>
      </div>
    </div>
  )
}

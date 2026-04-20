import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getBuildingPolls, createPoll, votePoll, deletePoll } from '@/lib/firestore'
import type { Poll } from '@/types'
import toast from 'react-hot-toast'
import { Plus, Vote, X, Trash2, Check, Clock } from 'lucide-react'
import { format, isPast } from 'date-fns'

export default function PollsPage() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const isChairman = appUser?.role === 'chairman'

  const [polls, setPolls] = useState<Poll[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    question: '', questionEn: '',
    options: [{ id: '1', text: '', textEn: '', votes: 0, voterIds: [] }, { id: '2', text: '', textEn: '', votes: 0, voterIds: [] }],
    endsAt: '',
  })

  const load = async () => {
    if (!buildingId) return
    const data = await getBuildingPolls(buildingId)
    setPolls(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [buildingId])

  const addOption = () => {
    setForm(f => ({
      ...f,
      options: [...f.options, { id: Date.now().toString(), text: '', textEn: '', votes: 0, voterIds: [] }]
    }))
  }

  const removeOption = (id: string) => {
    setForm(f => ({ ...f, options: f.options.filter(o => o.id !== id) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.question || form.options.some(o => !o.text) || !form.endsAt) {
      toast.error(t('common.required')); return
    }
    setSubmitting(true)
    try {
      await createPoll(buildingId!, {
        question: form.question, questionEn: form.questionEn,
        options: form.options,
        endsAt: new Date(form.endsAt),
        createdBy: appUser!.uid,
        isActive: true,
        totalVotes: 0,
      })
      toast.success(t('polls.pollAdded'))
      setShowModal(false)
      load()
    } catch { toast.error(t('common.error')) }
    finally { setSubmitting(false) }
  }

  const handleVote = async (pollId: string, optionId: string) => {
    try {
      await votePoll(pollId, optionId, appUser!.uid)
      toast.success(t('polls.voteSuccess'))
      load()
    } catch (err: any) {
      if (err.message === 'ALREADY_VOTED') toast.error(t('polls.alreadyVoted'))
      else toast.error(t('common.error'))
    }
  }

  const hasVoted = (poll: Poll) => poll.options.some(o => o.voterIds.includes(appUser!.uid))
  const isEnded = (poll: Poll) => isPast(new Date((poll.endsAt as any)?.toDate?.() || poll.endsAt))

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{t('polls.title')}</h1>
        {isChairman && (
          <button className="btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> {t('polls.addPoll')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
      ) : polls.length === 0 ? (
        <div className="card p-12 text-center">
          <Vote className="w-12 h-12 text-surface-300 mx-auto mb-3" />
          <p className="text-surface-500">გამოკითხვა არ არის</p>
        </div>
      ) : (
        <div className="space-y-4">
          {polls.map(poll => {
            const ended = isEnded(poll)
            const voted = hasVoted(poll)
            const showResults = voted || ended || isChairman
            const endsAtDate = (poll.endsAt as any)?.toDate?.() || new Date(poll.endsAt)

            return (
              <div key={poll.id} className="card p-5">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-semibold font-display text-surface-900">{poll.question}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      {ended
                        ? <span className="badge-gray"><Clock size={9} /> {t('polls.ended')}</span>
                        : <span className="badge-green"><Check size={9} /> {t('polls.active')}</span>
                      }
                      <span className="text-xs text-surface-400">
                        {ended ? 'დასრულდა' : 'მთავრდება'}: {format(endsAtDate, 'dd.MM.yyyy')}
                      </span>
                      <span className="text-xs text-surface-400">{poll.totalVotes} {t('polls.votes')}</span>
                    </div>
                  </div>
                  {isChairman && (
                    <button className="btn-ghost p-1.5 hover:text-red-600" onClick={async () => { await deletePoll(poll.id); load() }}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {poll.options.map(opt => {
                    const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0
                    return (
                      <div key={opt.id}>
                        {showResults ? (
                          <div className="relative rounded-xl overflow-hidden bg-surface-100 border border-surface-200">
                            <div
                              className="absolute left-0 top-0 bottom-0 bg-brand-100 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative flex items-center justify-between px-4 py-2.5">
                              <span className="text-sm font-medium text-surface-800">{opt.text}</span>
                              <span className="text-sm font-bold text-brand-700">{pct}% ({opt.votes})</span>
                            </div>
                          </div>
                        ) : (
                          <button
                            className="w-full text-left px-4 py-2.5 rounded-xl border border-surface-200 hover:border-brand-300 hover:bg-brand-50 transition-all text-sm font-medium text-surface-700"
                            onClick={() => handleVote(poll.id, opt.id)}
                            disabled={voted || ended}
                          >
                            {opt.text}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>

                {voted && !ended && (
                  <p className="text-xs text-brand-600 mt-3 flex items-center gap-1">
                    <Check size={11} /> {t('polls.voted')}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h3 className="section-title">{t('polls.addPoll')}</h3>
              <button className="btn-ghost p-1.5" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="label">{t('polls.question')} *</label>
                <input className="input" value={form.question} onChange={e => setForm({ ...form, question: e.target.value })} placeholder="კითხვა ქართულად" />
              </div>
              <div>
                <label className="label">{t('polls.questionEn')}</label>
                <input className="input" value={form.questionEn} onChange={e => setForm({ ...form, questionEn: e.target.value })} placeholder="Question in English" />
              </div>
              <div>
                <label className="label">{t('polls.options')} *</label>
                <div className="space-y-2">
                  {form.options.map((opt, i) => (
                    <div key={opt.id} className="flex gap-2">
                      <input
                        className="input flex-1"
                        value={opt.text}
                        onChange={e => setForm(f => ({ ...f, options: f.options.map(o => o.id === opt.id ? { ...o, text: e.target.value } : o) }))}
                        placeholder={`ვარიანტი ${i + 1}`}
                      />
                      {form.options.length > 2 && (
                        <button type="button" className="btn-ghost p-2 hover:text-red-600" onClick={() => removeOption(opt.id)}>
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button type="button" className="btn-ghost text-xs text-brand-600" onClick={addOption}>
                    <Plus size={12} /> {t('polls.addOption')}
                  </button>
                </div>
              </div>
              <div>
                <label className="label">{t('polls.endDate')} *</label>
                <input type="date" className="input" value={form.endsAt} onChange={e => setForm({ ...form, endsAt: e.target.value })} min={format(new Date(), 'yyyy-MM-dd')} />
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

import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import {
  getBuildingAnnouncements, createAnnouncement,
  updateAnnouncement, deleteAnnouncement
} from '@/lib/firestore'
import type { Announcement } from '@/types'
import toast from 'react-hot-toast'
import { Plus, Edit2, Trash2, X, Megaphone, Clock, Mail, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'

const PRIORITIES = ['normal', 'important', 'urgent'] as const

const EMPTY_FORM = {
  title: '', titleEn: '', content: '', contentEn: '',
  priority: 'normal' as Announcement['priority'], sendEmail: false,
}

export default function AnnouncementsPage() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const isChairman = appUser?.role === 'chairman'

  const [items, setItems] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editItem, setEditItem] = useState<Announcement | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)

  const load = async () => {
    if (!buildingId) return
    const data = await getBuildingAnnouncements(buildingId)
    setItems(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [buildingId])

  const openAdd = () => {
    setEditItem(null)
    setForm(EMPTY_FORM)
    setShowModal(true)
  }

  const openEdit = (a: Announcement) => {
    setEditItem(a)
    setForm({
      title: a.title, titleEn: a.titleEn || '',
      content: a.content, contentEn: a.contentEn || '',
      priority: a.priority, sendEmail: false,
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title || !form.content) { toast.error(t('common.required')); return }
    setSubmitting(true)
    try {
      if (editItem) {
        await updateAnnouncement(editItem.id, {
          title: form.title, titleEn: form.titleEn,
          content: form.content, contentEn: form.contentEn,
          priority: form.priority,
        })
        toast.success('შეტყობინება განახლდა')
      } else {
        await createAnnouncement(buildingId!, {
          title: form.title, titleEn: form.titleEn,
          content: form.content, contentEn: form.contentEn,
          priority: form.priority,
          authorId: appUser!.uid, authorName: appUser!.displayName,
        })
        toast.success(t('announcements.posted'))
      }
      setShowModal(false)
      load()
    } catch {
      toast.error(t('common.error'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(id)
    toast.success('წაიშალა')
    setDeleteConfirm(null)
    load()
  }

  const priorityStyle = (p: string) => {
    if (p === 'urgent') return 'bg-red-50 border-red-200 text-red-700'
    if (p === 'important') return 'bg-amber-50 border-amber-200 text-amber-700'
    return 'bg-brand-50 border-brand-200 text-brand-700'
  }

  const priorityDot = (p: string) => {
    if (p === 'urgent') return 'bg-red-500'
    if (p === 'important') return 'bg-amber-500'
    return 'bg-brand-500'
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{t('announcements.title')}</h1>
        {isChairman && (
          <button className="btn-primary" onClick={openAdd}>
            <Plus size={16} /> {t('announcements.addNew')}
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center">
          <Megaphone className="w-12 h-12 text-surface-300 mx-auto mb-3" />
          <p className="text-surface-500">{t('announcements.noAnnouncements')}</p>
          {isChairman && (
            <button className="btn-primary mt-4" onClick={openAdd}>
              {t('announcements.addNew')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map(a => (
            <div key={a.id} className={`card border cursor-pointer hover:shadow-card-hover transition-all ${priorityStyle(a.priority)}`}
              onClick={() => setExpanded(expanded === a.id ? null : a.id)}>
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div className={`mt-1.5 w-2.5 h-2.5 rounded-full flex-shrink-0 ${priorityDot(a.priority)}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold font-display text-surface-900">{a.title}</h3>
                      {isChairman && (
                        <div className="flex gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                          {a.emailSent && (
                            <span className="badge-green text-xs"><Mail size={10} /></span>
                          )}
                          <button className="btn-ghost p-1.5" onClick={() => openEdit(a)}>
                            <Edit2 size={13} />
                          </button>
                          <button className="btn-ghost p-1.5 hover:text-red-600" onClick={() => setDeleteConfirm(a.id)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className={`text-sm mt-1 ${expanded === a.id ? '' : 'line-clamp-2'} text-surface-700`}>
                      {a.content}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="flex items-center gap-1 text-xs text-surface-500">
                        <Clock size={10} />
                        {a.createdAt instanceof Date ? format(a.createdAt, 'dd.MM.yyyy HH:mm') : ''}
                      </span>
                      <span className="text-xs text-surface-500">— {a.authorName}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h3 className="section-title">{editItem ? t('announcements.editTitle') : t('announcements.addNew')}</h3>
              <button className="btn-ghost p-1.5" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="label">{t('announcements.announcementTitle')} *</label>
                <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="სათაური ქართულად" />
              </div>
              <div>
                <label className="label">{t('announcements.announcementTitleEn')}</label>
                <input className="input" value={form.titleEn} onChange={e => setForm({ ...form, titleEn: e.target.value })} placeholder="Title in English" />
              </div>
              <div>
                <label className="label">{t('announcements.content')} *</label>
                <textarea className="input min-h-[100px] resize-none" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="შინაარსი..." />
              </div>
              <div>
                <label className="label">{t('announcements.contentEn')}</label>
                <textarea className="input min-h-[80px] resize-none" value={form.contentEn} onChange={e => setForm({ ...form, contentEn: e.target.value })} placeholder="Content in English..." />
              </div>
              <div>
                <label className="label">{t('announcements.priority')}</label>
                <div className="flex gap-2">
                  {PRIORITIES.map(p => (
                    <button key={p} type="button"
                      className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-all ${
                        form.priority === p
                          ? p === 'urgent' ? 'bg-red-600 text-white border-red-600'
                          : p === 'important' ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-brand-600 text-white border-brand-600'
                          : 'border-surface-200 text-surface-600 hover:border-surface-300'
                      }`}
                      onClick={() => setForm({ ...form, priority: p })}
                    >
                      {t(`announcements.priority${p.charAt(0).toUpperCase() + p.slice(1)}`)}
                    </button>
                  ))}
                </div>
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

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-sm p-6 animate-slide-up">
            <h3 className="text-center font-display font-bold mb-2">შეტყობინების წაშლა</h3>
            <p className="text-center text-surface-500 text-sm mb-6">{t('announcements.deleteConfirm')}</p>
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

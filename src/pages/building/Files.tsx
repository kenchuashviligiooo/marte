import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getBuildingFiles, uploadFile, deleteFile, formatFileSize } from '@/lib/firestore'
import type { BuildingFile } from '@/types'
import toast from 'react-hot-toast'
import { Upload, Download, Trash2, X, FileText, FileImage, File, Search } from 'lucide-react'
import { format } from 'date-fns'

const CATEGORIES: BuildingFile['category'][] = ['document', 'report', 'contract', 'other']

export default function FilesPage() {
  const { t } = useTranslation()
  const { buildingId } = useParams()
  const { appUser } = useAuth()
  const isChairman = appUser?.role === 'chairman'
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [files, setFiles] = useState<BuildingFile[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', description: '', category: 'document' as BuildingFile['category'] })

  const load = async () => {
    if (!buildingId) return
    const data = await getBuildingFiles(buildingId)
    setFiles(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [buildingId])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setForm(f => ({ ...f, name: file.name.replace(/\.[^/.]+$/, '') }))
      setShowModal(true)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile || !form.name) { toast.error(t('common.required')); return }
    setUploading(true)
    try {
      await uploadFile(buildingId!, selectedFile, {
        name: form.name,
        description: form.description,
        category: form.category,
        uploadedBy: appUser!.displayName,
      })
      toast.success(t('files.fileUploaded'))
      setShowModal(false)
      setSelectedFile(null)
      setForm({ name: '', description: '', category: 'document' })
      if (fileInputRef.current) fileInputRef.current.value = ''
      load()
    } catch {
      toast.error(t('files.uploadError'))
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (f: BuildingFile) => {
    await deleteFile(f.id, (f as any).storagePath || '')
    toast.success(t('files.fileDeleted'))
    load()
  }

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <FileImage className="w-5 h-5 text-blue-500" />
    if (type.includes('pdf')) return <FileText className="w-5 h-5 text-red-500" />
    return <File className="w-5 h-5 text-surface-400" />
  }

  const filtered = files.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    (f.description || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="page-title">{t('files.title')}</h1>
        {isChairman && (
          <>
            <button className="btn-primary" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} /> {t('files.upload')}
            </button>
            <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} accept="*/*" />
          </>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
        <input className="input pl-9" placeholder={t('common.search')} value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <div className="p-8 text-center text-surface-400">{t('common.loading')}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText className="w-12 h-12 text-surface-300 mx-auto mb-3" />
          <p className="text-surface-500">{t('common.noData')}</p>
          {isChairman && (
            <button className="btn-primary mt-4" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} /> {t('files.upload')}
            </button>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-surface-100">
            {filtered.map(f => (
              <div key={f.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-50">
                <div className="w-10 h-10 bg-surface-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  {getFileIcon(f.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-surface-900 truncate">{f.name}</div>
                  <div className="text-xs text-surface-500 truncate">
                    {f.description} · {formatFileSize(f.size)} · {f.uploadedBy}
                  </div>
                </div>
                <div className="hidden md:block">
                  <span className="badge-gray text-xs">{t(`files.categories.${f.category}`)}</span>
                </div>
                <div className="text-xs text-surface-400 hidden md:block">
                  {f.uploadedAt ? format((f.uploadedAt as any)?.toDate?.() || f.uploadedAt, 'dd.MM.yyyy') : ''}
                </div>
                <div className="flex gap-1">
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="btn-ghost p-1.5" title={t('files.download')}>
                    <Download size={14} />
                  </a>
                  {isChairman && (
                    <button className="btn-ghost p-1.5 hover:text-red-600" onClick={() => handleDelete(f)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upload modal */}
      {showModal && selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-surface-0 rounded-2xl shadow-modal w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-surface-100">
              <h3 className="section-title">{t('files.upload')}</h3>
              <button className="btn-ghost p-1.5" onClick={() => { setShowModal(false); setSelectedFile(null) }}><X size={18} /></button>
            </div>
            <form onSubmit={handleUpload} className="p-5 space-y-4">
              <div className="bg-surface-50 rounded-xl p-3 flex items-center gap-3 border border-surface-200">
                {getFileIcon(selectedFile.type)}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-surface-900 truncate">{selectedFile.name}</div>
                  <div className="text-xs text-surface-500">{formatFileSize(selectedFile.size)}</div>
                </div>
              </div>
              <div>
                <label className="label">{t('files.fileName')} *</label>
                <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="label">{t('files.fileDescription')}</label>
                <input className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="მოკლე აღწერა" />
              </div>
              <div>
                <label className="label">{t('files.category')}</label>
                <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value as BuildingFile['category'] })}>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>{t(`files.categories.${c}`)}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => { setShowModal(false); setSelectedFile(null) }}>{t('common.cancel')}</button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={uploading}>
                  {uploading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Upload size={14} /> {t('files.upload')}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

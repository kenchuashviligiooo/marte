import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDocs, query, where, orderBy, serverTimestamp,
  writeBatch, getDoc, Timestamp
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updatePassword,
  signOut,
} from 'firebase/auth'
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage'
import { db, auth, storage } from '@/lib/firebase'
import type {
  Building, AppUser, Payment, Announcement,
  Poll, BudgetItem, BuildingFile, Subscription
} from '@/types'
import { format, addDays } from 'date-fns'

// ─── BUILDINGS ────────────────────────────────────────────────────────────────

export async function createBuilding(data: Omit<Building, 'id' | 'createdAt'>): Promise<string> {
  const ref = await addDoc(collection(db, 'buildings'), {
    ...data,
    createdAt: serverTimestamp(),
    isActive: true,
  })

  // Create subscription record
  await addDoc(collection(db, 'subscriptions'), {
    buildingId: ref.id,
    plan: 'basic',
    monthlyFee: 50,
    status: 'active',
    nextPaymentDate: addDays(new Date(), 30),
    createdAt: serverTimestamp(),
  })

  return ref.id
}

export async function updateBuilding(id: string, data: Partial<Building>) {
  await updateDoc(doc(db, 'buildings', id), { ...data, updatedAt: serverTimestamp() })
}

export async function toggleBuildingStatus(id: string, isActive: boolean) {
  await updateDoc(doc(db, 'buildings', id), { isActive, updatedAt: serverTimestamp() })
}

export async function deleteBuilding(id: string) {
  await deleteDoc(doc(db, 'buildings', id))
}

export async function getAllBuildings(): Promise<Building[]> {
  const snap = await getDocs(query(collection(db, 'buildings'), orderBy('createdAt', 'desc')))
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Building))
}

// ─── USERS / RESIDENTS ───────────────────────────────────────────────────────

export async function createResident(
  buildingId: string,
  data: { displayName: string; email: string; password: string; apartmentNumber: string; phone?: string }
): Promise<string> {
  // Save current user auth state - create resident without losing current session
  const currentUser = auth.currentUser
  const adminEmail = currentUser?.email || ''

  // Create Firebase Auth user
  const credential = await createUserWithEmailAndPassword(auth, data.email, data.password)
  const uid = credential.user.uid

  // Write to Firestore
  await writeBatch(db).set(doc(db, 'users', uid), {
    uid,
    email: data.email,
    displayName: data.displayName,
    role: 'resident',
    buildingId,
    apartmentNumber: data.apartmentNumber,
    phone: data.phone || '',
    isActive: true,
    createdAt: serverTimestamp(),
  }).commit()

  // Re-authenticate admin (if needed)
  // In production use Admin SDK via Cloud Functions for this
  return uid
}

export async function createChairman(
  buildingId: string,
  data: { displayName: string; email: string; password: string; phone?: string }
): Promise<string> {
  const credential = await createUserWithEmailAndPassword(auth, data.email, data.password)
  const uid = credential.user.uid

  await writeBatch(db).set(doc(db, 'users', uid), {
    uid,
    email: data.email,
    displayName: data.displayName,
    role: 'chairman',
    buildingId,
    phone: data.phone || '',
    isActive: true,
    createdAt: serverTimestamp(),
  }).commit()

  return uid
}

export async function getBuildingResidents(buildingId: string): Promise<AppUser[]> {
  const snap = await getDocs(
    query(collection(db, 'users'),
      where('buildingId', '==', buildingId),
      where('role', '==', 'resident'),
      orderBy('apartmentNumber')
    )
  )
  return snap.docs.map(d => ({ ...d.data() } as AppUser))
}

export async function updateResident(uid: string, data: Partial<AppUser>) {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() })
}

export async function toggleResidentStatus(uid: string, isActive: boolean) {
  await updateDoc(doc(db, 'users', uid), { isActive, updatedAt: serverTimestamp() })
}

// ─── PAYMENTS ────────────────────────────────────────────────────────────────

export async function generateMonthlyPayments(buildingId: string, month: string, amount: number) {
  const residents = await getBuildingResidents(buildingId)
  const batch = writeBatch(db)
  const dueDate = new Date(month + '-10') // due on 10th

  for (const resident of residents) {
    if (!resident.isActive) continue
    // Check if already exists
    const existing = await getDocs(
      query(collection(db, 'payments'),
        where('buildingId', '==', buildingId),
        where('userId', '==', resident.uid),
        where('month', '==', month)
      )
    )
    if (existing.empty) {
      const ref = doc(collection(db, 'payments'))
      batch.set(ref, {
        buildingId,
        userId: resident.uid,
        userName: resident.displayName,
        apartmentNumber: resident.apartmentNumber,
        amount,
        month,
        status: 'unpaid',
        dueDate: Timestamp.fromDate(dueDate),
        createdAt: serverTimestamp(),
      })
    }
  }
  await batch.commit()
}

export async function getPaymentsByMonth(buildingId: string, month: string): Promise<Payment[]> {
  const snap = await getDocs(
    query(collection(db, 'payments'),
      where('buildingId', '==', buildingId),
      where('month', '==', month),
      orderBy('apartmentNumber')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Payment))
}

export async function getResidentPayments(userId: string): Promise<Payment[]> {
  const snap = await getDocs(
    query(collection(db, 'payments'),
      where('userId', '==', userId),
      orderBy('month', 'desc')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Payment))
}

export async function markPaymentPaid(paymentId: string, note?: string) {
  await updateDoc(doc(db, 'payments', paymentId), {
    status: 'paid',
    paidAt: serverTimestamp(),
    note: note || '',
    updatedAt: serverTimestamp(),
  })
}

// ─── ANNOUNCEMENTS ───────────────────────────────────────────────────────────

export async function createAnnouncement(
  buildingId: string,
  data: Omit<Announcement, 'id' | 'createdAt' | 'emailSent'>
): Promise<string> {
  const ref = await addDoc(collection(db, 'announcements'), {
    ...data,
    buildingId,
    createdAt: serverTimestamp(),
    emailSent: false,
  })
  return ref.id
}

export async function updateAnnouncement(id: string, data: Partial<Announcement>) {
  await updateDoc(doc(db, 'announcements', id), { ...data, updatedAt: serverTimestamp() })
}

export async function deleteAnnouncement(id: string) {
  await deleteDoc(doc(db, 'announcements', id))
}

export async function getBuildingAnnouncements(buildingId: string): Promise<Announcement[]> {
  const snap = await getDocs(
    query(collection(db, 'announcements'),
      where('buildingId', '==', buildingId),
      orderBy('createdAt', 'desc')
    )
  )
  return snap.docs.map(d => ({
    id: d.id,
    ...d.data(),
    createdAt: d.data().createdAt?.toDate() || new Date()
  } as Announcement))
}

// ─── POLLS ───────────────────────────────────────────────────────────────────

export async function createPoll(buildingId: string, data: Omit<Poll, 'id' | 'createdAt' | 'totalVotes'>): Promise<string> {
  const ref = await addDoc(collection(db, 'polls'), {
    ...data,
    buildingId,
    totalVotes: 0,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getBuildingPolls(buildingId: string): Promise<Poll[]> {
  const snap = await getDocs(
    query(collection(db, 'polls'),
      where('buildingId', '==', buildingId),
      orderBy('createdAt', 'desc')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Poll))
}

export async function votePoll(pollId: string, optionId: string, userId: string) {
  const pollRef = doc(db, 'polls', pollId)
  const pollSnap = await getDoc(pollRef)
  if (!pollSnap.exists()) return

  const poll = pollSnap.data() as Poll
  const alreadyVoted = poll.options.some(o => o.voterIds.includes(userId))
  if (alreadyVoted) throw new Error('ALREADY_VOTED')

  const updatedOptions = poll.options.map(o =>
    o.id === optionId
      ? { ...o, votes: o.votes + 1, voterIds: [...o.voterIds, userId] }
      : o
  )
  await updateDoc(pollRef, {
    options: updatedOptions,
    totalVotes: poll.totalVotes + 1,
  })
}

export async function deletePoll(id: string) {
  await deleteDoc(doc(db, 'polls', id))
}

// ─── BUDGET ──────────────────────────────────────────────────────────────────

export async function addBudgetItem(buildingId: string, data: Omit<BudgetItem, 'id'>): Promise<string> {
  const ref = await addDoc(collection(db, 'budget'), {
    ...data,
    buildingId,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getBudgetItems(buildingId: string, month?: string): Promise<BudgetItem[]> {
  let q = query(
    collection(db, 'budget'),
    where('buildingId', '==', buildingId),
    orderBy('date', 'desc')
  )
  if (month) {
    q = query(
      collection(db, 'budget'),
      where('buildingId', '==', buildingId),
      where('month', '==', month),
      orderBy('date', 'desc')
    )
  }
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as BudgetItem))
}

export async function deleteBudgetItem(id: string) {
  await deleteDoc(doc(db, 'budget', id))
}

// ─── FILES ───────────────────────────────────────────────────────────────────

export async function uploadFile(
  buildingId: string,
  file: File,
  meta: { name: string; description?: string; category: BuildingFile['category']; uploadedBy: string }
): Promise<string> {
  const path = `buildings/${buildingId}/files/${Date.now()}_${file.name}`
  const storageRef = ref(storage, path)
  await uploadBytes(storageRef, file)
  const url = await getDownloadURL(storageRef)

  const docRef = await addDoc(collection(db, 'files'), {
    buildingId,
    name: meta.name,
    description: meta.description || '',
    url,
    storagePath: path,
    size: file.size,
    type: file.type,
    category: meta.category,
    uploadedBy: meta.uploadedBy,
    uploadedAt: serverTimestamp(),
  })
  return docRef.id
}

export async function getBuildingFiles(buildingId: string): Promise<BuildingFile[]> {
  const snap = await getDocs(
    query(collection(db, 'files'),
      where('buildingId', '==', buildingId),
      orderBy('uploadedAt', 'desc')
    )
  )
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as BuildingFile))
}

export async function deleteFile(id: string, storagePath: string) {
  await deleteDoc(doc(db, 'files', id))
  try {
    await deleteObject(ref(storage, storagePath))
  } catch { /* ignore if already deleted */ }
}

// ─── SUBSCRIPTIONS ───────────────────────────────────────────────────────────

export async function getSubscriptions(): Promise<Subscription[]> {
  const snap = await getDocs(collection(db, 'subscriptions'))
  return snap.docs.map(d => ({ ...d.data() } as Subscription))
}

export async function updateSubscriptionStatus(buildingId: string, status: Subscription['status']) {
  const snap = await getDocs(query(collection(db, 'subscriptions'), where('buildingId', '==', buildingId)))
  if (!snap.empty) {
    await updateDoc(snap.docs[0].ref, { status, updatedAt: serverTimestamp() })
  }
  await toggleBuildingStatus(buildingId, status === 'active')
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

export function generatePassword(length = 10): string {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#'
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export function formatMonth(date: Date): string {
  return format(date, 'yyyy-MM')
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

export type UserRole = 'superAdmin' | 'chairman' | 'resident'

export interface Building {
  id: string
  name: string
  address: string
  city: string
  totalApartments: number
  chairmanId: string
  chairmanName: string
  chairmanEmail: string
  chairmanPhone: string
  monthlyFee: number
  isActive: boolean
  createdAt: Date
  logoUrl?: string
  description?: string
  bankAccount?: string
  subdomain?: string
}

export interface AppUser {
  uid: string
  email: string
  displayName: string
  role: UserRole
  buildingId?: string
  apartmentNumber?: string
  phone?: string
  isActive: boolean
  createdAt: Date
  lastLogin?: Date
  photoURL?: string
}

export interface Payment {
  id: string
  buildingId: string
  userId: string
  userName: string
  apartmentNumber: string
  amount: number
  month: string // "2024-06" format
  status: 'paid' | 'unpaid' | 'overdue' | 'partial'
  paidAt?: Date
  dueDate: Date
  note?: string
  receiptUrl?: string
}

export interface Announcement {
  id: string
  buildingId: string
  title: string
  titleEn?: string
  content: string
  contentEn?: string
  authorId: string
  authorName: string
  priority: 'normal' | 'important' | 'urgent'
  createdAt: Date
  attachments?: string[]
  emailSent: boolean
}

export interface Poll {
  id: string
  buildingId: string
  question: string
  questionEn?: string
  options: PollOption[]
  createdAt: Date
  endsAt: Date
  createdBy: string
  isActive: boolean
  totalVotes: number
}

export interface PollOption {
  id: string
  text: string
  textEn?: string
  votes: number
  voterIds: string[]
}

export interface BudgetItem {
  id: string
  buildingId: string
  category: string
  description: string
  amount: number
  type: 'income' | 'expense'
  date: Date
  addedBy: string
  receiptUrl?: string
  month: string
}

export interface BuildingFile {
  id: string
  buildingId: string
  name: string
  description?: string
  url: string
  size: number
  type: string
  uploadedBy: string
  uploadedAt: Date
  category: 'document' | 'report' | 'contract' | 'other'
}

export interface Subscription {
  buildingId: string
  plan: 'basic' | 'pro'
  monthlyFee: number
  nextPaymentDate: Date
  status: 'active' | 'suspended' | 'cancelled'
  lastPaymentDate?: Date
}

export interface NotificationLog {
  id: string
  buildingId: string
  type: 'payment_reminder' | 'announcement' | 'system'
  recipients: string[]
  subject: string
  sentAt: Date
  status: 'sent' | 'failed'
}

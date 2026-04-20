# Marte — კორპუსის ციფრული მართვის პლატფორმა

## 🚀 სწრაფი დაყენება

### 1. Firebase პროექტის შექმნა

1. გადადი [Firebase Console](https://console.firebase.google.com)
2. შექმენი ახალი პროექტი (სახელი: `marte` ან სხვა)
3. ჩართე შემდეგი სერვისები:
   - **Authentication** → Email/Password provider
   - **Firestore** → Production mode
   - **Storage** → Production mode
   - **Hosting**

### 2. Firebase Config-ის ჩასმა

გახსენი `src/lib/firebase.ts` და ჩაანაცვლე კონფიგი:

```typescript
// Firebase Console → Project Settings → Your Apps → Web App → Config
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
}
```

### 3. სუპერ ადმინის შექმნა

Firebase Console → Authentication → Add user:
- Email: `admin@marte.ge`
- Password: (შენი პაროლი)

Firebase Console → Firestore → `users` collection → Add document:
```
Document ID: (Firebase Authentication-ში შექმნილი uid)
Fields:
  uid: "same-uid-here"
  email: "admin@marte.ge"
  displayName: "Super Admin"
  role: "superAdmin"
  isActive: true
  createdAt: (current timestamp)
```

### 4. Firestore Security Rules

Firebase Console → Firestore → Rules → ჩასვი `firebase/firestore.rules`-ის შინაარსი

### 5. Storage Rules

Firebase Console → Storage → Rules → ჩასვი `firebase/storage.rules`-ის შინაარსი

### 6. Composite Indexes (Firestore)

Firebase Console → Firestore → Indexes → Create the following composite indexes:

| Collection | Field 1 | Field 2 | Field 3 |
|---|---|---|---|
| payments | buildingId | month | apartmentNumber |
| payments | userId | month (desc) | — |
| announcements | buildingId | createdAt (desc) | — |
| polls | buildingId | createdAt (desc) | — |
| budget | buildingId | month | date (desc) |
| files | buildingId | uploadedAt (desc) | — |
| users | buildingId | role | apartmentNumber |

**შენიშვნა:** Firestore ავტომატურად მოგთხოვს index-ების შექმნას Console-ში — error message-ში იქნება პირდაპირი ბმული.

### 7. პროექტის გაშვება

```bash
cd marte
npm install
npm run dev
```

პლატფორმა გაიხსნება: http://localhost:5173

---

## 📦 Deploy (Firebase Hosting)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select: dist folder, SPA: yes
npm run build
firebase deploy
```

---

## ☁️ Cloud Functions (ელ.ფოსტა)

```bash
cd firebase/functions
npm install firebase-functions firebase-admin nodemailer
npm install -D typescript @types/node

# Gmail App Password-ის შექმნა:
# Google Account → Security → 2-Step Verification → App passwords

firebase functions:config:set email.user="your@gmail.com" email.password="yourapppassword"
firebase deploy --only functions
```

---

## 🏗️ არქიტექტურა

```
მომხმარებლის როლები:
  superAdmin  → ყველა კორპუსის მართვა, billing, platform
  chairman    → ერთი კორპუსის მართვა (მაცხოვრებლები, გადასახადები, ბიუჯეტი...)
  resident    → კითხვა-მხოლოდ (შეტყობინებები, გადასახადები, გამოკითხვები, ფაილები)

Firestore სტრუქტურა:
  /users/{uid}
  /buildings/{buildingId}
  /subscriptions/{subId}
  /announcements/{announcementId}
  /payments/{paymentId}
  /polls/{pollId}
  /budget/{itemId}
  /files/{fileId}
```

---

## 🔒 უსაფრთხოება

- Firebase Authentication — სანდო auth
- Firestore Security Rules — server-side validation
- Role-based access control (RBAC) via Custom Claims + Firestore roles
- Storage rules — file type + size validation
- isActive flag — ანგარიშის გათიშვა instant

---

## 🌐 ენები

- **ქართული** (ka) — default
- **ინგლისური** (en)

გადართვა: sidebar-ში "English / ქართული" ღილაკი

---

## 📧 ელ.ფოსტის შეტყობინებები

Cloud Functions ავტომატურად აგზავნის:
1. **გადასახადის შეხსენება** — ყოველდღე 9:00-ზე, 2 დღით ადრე
2. **ახალი შეტყობინება** — Firestore trigger-ით instantly
3. **მაცხოვრებლის credentials** — ხელით (callable function)

---

## 🎨 Tech Stack

| ტექნოლოგია | გამოყენება |
|---|---|
| React 18 + TypeScript | Frontend framework |
| Vite | Build tool |
| Tailwind CSS | Styling |
| Firebase Auth | Authentication |
| Firestore | Database |
| Firebase Storage | File storage |
| Firebase Functions | Backend logic + email |
| Firebase Hosting | Deployment |
| react-router-dom v6 | Routing |
| react-i18next | Internationalisation |
| react-hot-toast | Notifications |
| lucide-react | Icons |
| recharts | Charts (budget) |
| date-fns | Date utilities |
| Syne + DM Sans | Typography |

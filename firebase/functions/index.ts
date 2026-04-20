import * as functions from 'firebase-functions'
import * as admin from 'firebase-admin'
import * as nodemailer from 'nodemailer'

admin.initializeApp()
const db = admin.firestore()

// Configure your email provider (Gmail, SendGrid, etc.)
// Set these in Firebase Functions config:
// firebase functions:config:set email.user="your@gmail.com" email.password="apppassword"
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: functions.config().email?.user || 'your@gmail.com',
    pass: functions.config().email?.password || 'yourapppassword',
  },
})

// ─── Send payment reminders ──────────────────────────────────────────────────
// Runs every day at 9:00 AM Georgia time
export const sendPaymentReminders = functions
  .region('europe-west1')
  .pubsub.schedule('0 9 * * *')
  .timeZone('Asia/Tbilisi')
  .onRun(async () => {
    const today = new Date()
    const twoDaysFromNow = new Date(today)
    twoDaysFromNow.setDate(today.getDate() + 2)

    // Get all unpaid payments due in 2 days
    const paymentsSnap = await db.collection('payments')
      .where('status', '==', 'unpaid')
      .get()

    for (const paymentDoc of paymentsSnap.docs) {
      const payment = paymentDoc.data()
      const dueDate = payment.dueDate?.toDate()
      if (!dueDate) continue

      const daysDiff = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      if (daysDiff !== 2) continue

      // Get user
      const userDoc = await db.collection('users').doc(payment.userId).get()
      if (!userDoc.exists) continue
      const user = userDoc.data()!
      if (!user.isActive) continue

      // Get building
      const buildingDoc = await db.collection('buildings').doc(payment.buildingId).get()
      if (!buildingDoc.exists) continue
      const building = buildingDoc.data()!

      const mailOptions = {
        from: `"Marte Platform" <${functions.config().email?.user}>`,
        to: user.email,
        subject: `⏰ გადასახდელი ${payment.amount}₾ — ${building.name}`,
        html: `
          <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 24px; background: #f8f8fc;">
            <div style="background: white; border-radius: 16px; padding: 32px; border: 1px solid #e4e4f0;">
              <div style="text-align: center; margin-bottom: 24px;">
                <div style="display: inline-block; background: linear-gradient(135deg, #4d52e5, #6171f1); border-radius: 12px; padding: 12px 20px; color: white; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">
                  Marte
                </div>
              </div>
              <h2 style="color: #14142e; margin: 0 0 8px; font-size: 22px;">გამარჯობა, ${user.displayName}! 👋</h2>
              <p style="color: #555578; margin: 0 0 24px; line-height: 1.6;">შეგახსენებთ, რომ 2 დღეში გადასახდელი გაქვთ:</p>

              <div style="background: #f0f4ff; border-radius: 12px; padding: 20px; border: 1px solid #c7d6fe; margin-bottom: 24px;">
                <div style="font-size: 32px; font-weight: 800; color: #4d52e5; margin-bottom: 4px;">₾${payment.amount}</div>
                <div style="color: #4041ca; font-size: 14px;">${building.name} — ბინა #${payment.apartmentNumber}</div>
                <div style="color: #7878a0; font-size: 13px; margin-top: 4px;">გადახდის ვადა: ${dueDate.toLocaleDateString('ka-GE')}</div>
              </div>

              <p style="color: #555578; font-size: 14px; margin: 0;">
                გთხოვთ დროულად გადაიხადოთ. კითხვების შემთხვევაში დაუკავშირდით თავჯდომარეს:
                <strong>${building.chairmanName}</strong> (${building.chairmanPhone})
              </p>
            </div>
            <p style="text-align: center; color: #a8a8c8; font-size: 12px; margin-top: 16px;">
              © ${new Date().getFullYear()} Marte Platform · ${building.name}
            </p>
          </div>
        `,
      }

      try {
        await transporter.sendMail(mailOptions)
        console.log(`Reminder sent to ${user.email}`)
      } catch (err) {
        console.error(`Failed to send to ${user.email}:`, err)
      }
    }

    return null
  })

// ─── Send announcement email ──────────────────────────────────────────────────
export const onAnnouncementCreated = functions
  .region('europe-west1')
  .firestore.document('announcements/{announcementId}')
  .onCreate(async (snap, context) => {
    const announcement = snap.data()
    if (!announcement.emailSent === false) return // Only send if not already sent

    const buildingDoc = await db.collection('buildings').doc(announcement.buildingId).get()
    if (!buildingDoc.exists) return
    const building = buildingDoc.data()!
    if (!building.isActive) return

    // Get all active residents
    const residentsSnap = await db.collection('users')
      .where('buildingId', '==', announcement.buildingId)
      .where('isActive', '==', true)
      .get()

    const priorityEmoji = announcement.priority === 'urgent' ? '🚨' : announcement.priority === 'important' ? '⚠️' : '📢'
    const priorityColor = announcement.priority === 'urgent' ? '#dc2626' : announcement.priority === 'important' ? '#d97706' : '#4d52e5'

    for (const residentDoc of residentsSnap.docs) {
      const resident = residentDoc.data()
      if (!resident.email) continue

      const mailOptions = {
        from: `"${building.name} — Marte" <${functions.config().email?.user}>`,
        to: resident.email,
        subject: `${priorityEmoji} ${announcement.title} — ${building.name}`,
        html: `
          <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 24px; background: #f8f8fc;">
            <div style="background: white; border-radius: 16px; padding: 32px; border: 1px solid #e4e4f0;">
              <div style="text-align: center; margin-bottom: 24px;">
                <div style="display: inline-block; background: linear-gradient(135deg, #4d52e5, #6171f1); border-radius: 12px; padding: 12px 20px; color: white; font-size: 20px; font-weight: 800;">
                  Marte
                </div>
              </div>
              <div style="display: inline-block; background: ${priorityColor}15; color: ${priorityColor}; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 20px; border: 1px solid ${priorityColor}30; margin-bottom: 16px;">
                ${priorityEmoji} ${announcement.priority === 'urgent' ? 'გადაუდებელი' : announcement.priority === 'important' ? 'მნიშვნელოვანი' : 'შეტყობინება'}
              </div>
              <h2 style="color: #14142e; margin: 0 0 16px; font-size: 20px;">${announcement.title}</h2>
              <p style="color: #3a3a58; margin: 0 0 24px; line-height: 1.7; white-space: pre-wrap;">${announcement.content}</p>
              <div style="border-top: 1px solid #e4e4f0; padding-top: 16px;">
                <p style="color: #888780; font-size: 13px; margin: 0;">
                  ${building.name} — ${announcement.authorName}
                </p>
              </div>
            </div>
            <p style="text-align: center; color: #a8a8c8; font-size: 12px; margin-top: 16px;">
              © ${new Date().getFullYear()} Marte Platform
            </p>
          </div>
        `,
      }

      try {
        await transporter.sendMail(mailOptions)
      } catch (err) {
        console.error(`Failed to send announcement to ${resident.email}:`, err)
      }
    }

    // Mark as email sent
    await snap.ref.update({ emailSent: true })
    return null
  })

// ─── Send credentials to new resident ────────────────────────────────────────
export const sendResidentCredentials = functions
  .region('europe-west1')
  .https.onCall(async (data, context) => {
    if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'Not authenticated')

    const { email, password, displayName, buildingName, apartmentNumber } = data

    const mailOptions = {
      from: `"Marte Platform" <${functions.config().email?.user}>`,
      to: email,
      subject: `🏠 მოგესალმებით ${buildingName}-ში — Marte`,
      html: `
        <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px 24px; background: #f8f8fc;">
          <div style="background: white; border-radius: 16px; padding: 32px; border: 1px solid #e4e4f0;">
            <div style="text-align: center; margin-bottom: 24px;">
              <div style="display: inline-block; background: linear-gradient(135deg, #4d52e5, #6171f1); border-radius: 12px; padding: 12px 20px; color: white; font-size: 20px; font-weight: 800;">
                Marte
              </div>
            </div>
            <h2 style="color: #14142e; margin: 0 0 8px;">მოგესალმებით, ${displayName}! 🏠</h2>
            <p style="color: #555578; margin: 0 0 24px; line-height: 1.6;">
              თქვენ დარეგისტრირდით Marte-ის პლატფორმაზე — <strong>${buildingName}</strong>, ბინა #${apartmentNumber}
            </p>
            <div style="background: #f0f4ff; border-radius: 12px; padding: 20px; border: 1px solid #c7d6fe; margin-bottom: 24px;">
              <div style="margin-bottom: 12px;">
                <div style="font-size: 12px; color: #7878a0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">ელ.ფოსტა</div>
                <div style="font-size: 16px; font-weight: 600; color: #14142e; font-family: monospace;">${email}</div>
              </div>
              <div>
                <div style="font-size: 12px; color: #7878a0; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">პაროლი</div>
                <div style="font-size: 16px; font-weight: 600; color: #14142e; font-family: monospace;">${password}</div>
              </div>
            </div>
            <p style="color: #555578; font-size: 14px; line-height: 1.6;">
              შეგიძლიათ შეხვიდეთ სისტემაში და ნახოთ შეტყობინებები, გადასახადები და სხვა ინფორმაცია.
              შესვლის შემდეგ გირჩევთ შეცვალოთ პაროლი.
            </p>
          </div>
          <p style="text-align: center; color: #a8a8c8; font-size: 12px; margin-top: 16px;">
            © ${new Date().getFullYear()} Marte Platform · ${buildingName}
          </p>
        </div>
      `,
    }

    await transporter.sendMail(mailOptions)
    return { success: true }
  })

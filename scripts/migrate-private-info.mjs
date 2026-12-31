/**
 * One-off migration: moves legacy private fields off the public listing document.
 *
 * Previously `listings/{id}` stored ownerPhone, ownerNid and docPaths, which made them
 * readable to anyone because approved listings are publicly readable. This script copies
 * them into `listings/{id}/private/info` and deletes them from the public document
 * (keeping `docCount` so admin screens still show the document count).
 *
 * Usage (from project root, Node 20.6+):
 *   node --env-file=.env.local scripts/migrate-private-info.mjs
 */
import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

function readEnv(name) {
  const raw = process.env[name]
  if (!raw) return ''
  return raw.trim().replace(/^["']|["']$/g, '').trim()
}

const projectId = readEnv('FIREBASE_ADMIN_PROJECT_ID') || readEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID')
const clientEmail = readEnv('FIREBASE_ADMIN_CLIENT_EMAIL')
const privateKey = readEnv('FIREBASE_ADMIN_PRIVATE_KEY').replace(/\\n/g, '\n')

if (!projectId || !clientEmail || !privateKey.includes('BEGIN PRIVATE KEY')) {
  console.error(
    'Missing Firebase Admin credentials. Run with: node --env-file=.env.local scripts/migrate-private-info.mjs',
  )
  process.exit(1)
}

if (getApps().length === 0) {
  initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
}
const db = getFirestore()

const snap = await db.collection('listings').get()
let migrated = 0
let alreadyClean = 0

for (const docSnap of snap.docs) {
  const data = docSnap.data()
  const hasLegacy =
    'ownerPhone' in data ||
    'ownerNid' in data ||
    'docPaths' in data ||
    'dagNo' in data ||
    'khatianNo' in data
  if (!hasLegacy) {
    alreadyClean++
    continue
  }

  const privateRef = docSnap.ref.collection('private').doc('info')
  const privateSnap = await privateRef.get()
  const existing = privateSnap.exists ? privateSnap.data() : {}

  const ownerPhone = existing.ownerPhone ?? data.ownerPhone ?? ''
  const ownerNid = existing.ownerNid ?? data.ownerNid ?? ''
  const docPaths = Array.isArray(existing.docPaths)
    ? existing.docPaths
    : Array.isArray(data.docPaths)
      ? data.docPaths
      : []
  const dagNo = existing.dagNo ?? data.dagNo ?? ''
  const khatianNo = existing.khatianNo ?? data.khatianNo ?? ''

  await privateRef.set({ ownerPhone, ownerNid, docPaths, dagNo, khatianNo }, { merge: true })
  await docSnap.ref.update({
    ownerPhone: FieldValue.delete(),
    ownerNid: FieldValue.delete(),
    docPaths: FieldValue.delete(),
    dagNo: FieldValue.delete(),
    khatianNo: FieldValue.delete(),
    docCount: docPaths.length,
  })

  migrated++
  console.log(`migrated ${docSnap.id}`)
}

console.log(`Done. migrated=${migrated} alreadyClean=${alreadyClean} total=${snap.size}`)

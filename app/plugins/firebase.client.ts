import { getApps, initializeApp, type FirebaseOptions } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getDatabase } from 'firebase/database'
import type { FirebasePublicRuntimeConfig } from '@/types/plugins'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const firebaseConfig = config.public.firebase as FirebasePublicRuntimeConfig as FirebaseOptions

  try {
    const app = getApps().find((item) => item.name === 'todovue') ||
      initializeApp(firebaseConfig, 'todovue')
    let firestore: ReturnType<typeof getFirestore> | undefined
    let database: ReturnType<typeof getDatabase> | undefined

    try {
      firestore = getFirestore(app)
    } catch {
      console.warn('Firebase Firestore is unavailable.')
    }

    try {
      const url = new URL(firebaseConfig.databaseURL || '')
      const isFirebaseHost = /(^|\.)(firebaseio\.com|firebasedatabase\.app)$/.test(url.hostname)
      if (url.protocol !== 'https:' || !isFirebaseHost) {
        throw new Error('Invalid Firebase database URL')
      }
      database = getDatabase(app)
    } catch {
      console.warn('Firebase Realtime Database is unavailable or not configured.')
    }

    return {
      provide: {
        firestore,
        database
      }
    }
  } catch {
    console.warn('Firebase is unavailable or not configured.')
  }
})

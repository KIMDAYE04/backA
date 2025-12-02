import mongoose, { Mongoose } from 'mongoose'

const DB_URI: string =
  process.env.DB_URI ??
  (() => {
    throw new Error('Please define DB_URI')
  })()

const MAX_RETRY = 5
const BASE_DELAY_MS = 1000

let cached = global.mongoose
if (!cached) {
  cached = { conn: null, promise: null }
  global.mongoose = cached
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function connectWithRetry(): Promise<Mongoose> {
  let attempt = 0
  if (cached.conn) return cached.conn

  while (attempt < MAX_RETRY) {
    try {
      attempt += 1
      console.log(`[MongoDB] Connecting... (attempt ${attempt}/${MAX_RETRY})`)
      const conn = await mongoose.connect(DB_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      })
      console.log('[MongoDB] Connected successfully ✅')
      return conn
    } catch (err: unknown) {
      attempt += 1
      // any 대신 unknown + 타입 가드
      const message = err instanceof Error ? err.message : String(err)
      console.warn(
        `[MongoDB] Connection failed on attempt ${attempt}/${MAX_RETRY}:`,
        message
      )

      if (attempt >= MAX_RETRY) {
        console.error('[MongoDB] All reconnection attempts failed ❌')
        throw err
      }

      const delayMs = BASE_DELAY_MS * Math.pow(2, attempt - 1)
      console.log(`[MongoDB] Retry in ${delayMs}ms...`)
      await delay(delayMs)
    }
  }

  throw new Error('Unexpected MongoDB connection flow')
}

export default async function dbConnect(): Promise<Mongoose> {
  if (cached.conn) return cached.conn
  if (!cached.promise) cached.promise = connectWithRetry()

  try {
    cached.conn = await cached.promise
  } catch (err: unknown) {
    cached.promise = null
    throw err
  }

  return cached.conn!
}

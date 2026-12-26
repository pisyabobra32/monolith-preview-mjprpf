import { appendFile, mkdir } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { carClasses, estimate, services, validCar, validPhone } from '../src/estimate.ts'
import type { CarClass, Service } from '../src/estimate.ts'

const limit = 4096
const folder = process.env.BOOKINGS_DIR || '.data'

function parseBooking(input: unknown) {
  if (!input || typeof input !== 'object') return
  const { phone, vehicle, selection } = input as Record<string, unknown>
  if (typeof phone !== 'string' || !validPhone(phone)) return
  if (typeof vehicle !== 'string' || !validCar(vehicle)) return
  const contact = { phone, vehicle: vehicle.trim() }
  if (selection == null) return contact
  if (typeof selection !== 'object') return
  const { car, items } = selection as Record<string, unknown>
  if (typeof car !== 'string' || !Object.hasOwn(carClasses, car)) return
  if (!Array.isArray(items) || !items.length || items.length !== new Set(items).size) return
  if (!items.every(id => typeof id === 'string' && Object.hasOwn(services, id))) return
  if (items.includes('full') && items.includes('zones')) return
  const quote = estimate({ car: car as CarClass, items: items as Service[] })
  return {
    ...contact,
    estimate: {
      car: carClasses[quote.car].name,
      services: quote.items.map(id => services[id].name),
      total: quote.total,
      days: quote.days,
    },
  }
}

export async function receiveBooking(req: IncomingMessage, res: ServerResponse) {
  function respond(code: number, id?: string) {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ ok: code === 201, id }))
  }
  if (req.method !== 'POST') return respond(405)
  if (req.headers['sec-fetch-site'] === 'cross-site') return respond(403)
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return respond(415)
  if (Number(req.headers['content-length']) > limit) return respond(413)
  let data: unknown
  try {
    let size = 0
    const chunks: Buffer[] = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > limit) return respond(413)
      chunks.push(chunk)
    }
    data = JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    return respond(400)
  }
  const booking = parseBooking(data)
  if (!booking) return respond(422)

  const id = randomUUID()
  const record = JSON.stringify({ id, createdAt: new Date().toISOString(), ...booking })
  try {
    await mkdir(folder, { recursive: true, mode: 0o700 })
    await appendFile(join(folder, 'bookings.ndjson'), record + '\n', { mode: 0o600 })
    respond(201, id)
  } catch {
    console.error('MONOLITH: не удалось сохранить заявку. Проверьте права на каталог заявок.')
    respond(500)
  }
}

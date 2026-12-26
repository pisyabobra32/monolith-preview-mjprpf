import { createServer } from 'node:http'
import sirv from 'sirv'
import { receiveBooking } from './booking.ts'

const serve = sirv('dist', { etag: true })
const port = Number(process.env.PORT ?? 4173)
const host = process.env.HOST ?? '127.0.0.1'

createServer((req, res) => {
  if (req.url?.split('?')[0] === '/api/bookings') return void receiveBooking(req, res)
  serve(req, res)
}).listen(port, host, () => {
  console.log(`MONOLITH — http://${host}:${port}/`)
})

export const carClasses = {
  sedan: { name: 'Седан / Купе', factor: 1 },
  suv: { name: 'Кроссовер / Внедорожник', factor: 1.2 },
  sport: { name: 'Спорткар / Суперкар', factor: 1.4 },
}

export const services = {
  full: { name: 'Полиуретан целиком', price: 220_000, days: 5 },
  zones: { name: 'Оклейка зон риска', price: 75_000, days: 2 },
  ceramic: { name: 'Керамика 3 слоя', price: 30_000, days: 2 },
  polish: { name: 'Восстановительная полировка', price: 25_000, days: 1 },
  trim: { name: 'Антихром', price: 18_000, days: 1 },
  interior: { name: 'Детейлинг салона', price: 16_000, days: 1 },
}

export type CarClass = keyof typeof carClasses
export type Service = keyof typeof services
export type Selection = { car: CarClass; items: Service[] }
export type Estimate = Selection & { total: number; days: number }
export const carIds = Object.keys(carClasses) as CarClass[]
export const serviceIds = Object.keys(services) as Service[]

export function priceFor(id: Service, car: CarClass) {
  return Math.round(services[id].price * carClasses[car].factor)
}

export function estimate({ car, items }: Selection): Estimate {
  const total = items.reduce((sum, id) => sum + priceFor(id, car), 0)
  const days = items.reduce((sum, id) => sum + services[id].days, 0)
  return { car, items, total, days: days + Number(car !== 'sedan' && days > 1) }
}

// A complete wrap already covers the high-impact areas.
export function toggleService(items: Service[], id: Service) {
  if (items.includes(id)) return items.filter((item) => item !== id)
  const replaces = id === 'full' ? 'zones' : id === 'zones' ? 'full' : null
  return [...items.filter((item) => item !== replaces), id]
}

const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
export const money = (value: number) => rubles.format(value) + '\u00a0₽'
const plural = new Intl.PluralRules('ru-RU')
export function duration(days: number) {
  const rule = plural.select(days)
  return days + '\u00a0' + (rule === 'one' ? 'день' : rule === 'few' ? 'дня' : 'дней')
}

export function validCar(value: string) {
  return /^([\p{L}\d .,'’&+()/\-–—]){2,60}$/u.test(value.trim()) && /\p{L}/u.test(value)
}

export const validPhone = (value: string) => /^\+7[3489]\d{9}$/.test(value)

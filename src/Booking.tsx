import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { motion } from 'framer-motion'
import { Check, LoaderCircle } from 'lucide-react'
import type { Estimate } from './estimate'
import { carClasses, duration, money, services, validCar, validPhone } from './estimate'
import { Arrow } from './ui'

const demo = import.meta.env.DEMO_BOOKING

function digits(text: string) {
  return text.replace(/\D/g, '')
}

function formatPhone(input: string) {
  if (!input) return ''
  const local = input.slice(1, 11)
  let result = '+7'
  if (local) result += ' (' + local.slice(0, 3)
  if (local.length > 3) result += ') ' + local.slice(3, 6)
  if (local.length > 6) result += '-' + local.slice(6, 8)
  if (local.length > 8) result += '-' + local.slice(8, 10)
  return result
}

function caretAfterDigits(formatted: string, count: number) {
  if (count < 1) return 0
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted.charAt(i)) && --count === 0) return i + 1
  }
  return formatted.length
}

function QuoteSummary({ quote }: { quote: Estimate }) {
  return (
    <div className="booking-quote">
      <strong>{carClasses[quote.car].name}</strong>
      <ul>{quote.items.map(id => <li key={id}>{services[id].name}</li>)}</ul>
      <div className="flex items-center justify-between gap-3 font-mono">
        <span>{money(quote.total)}</span> <span>{duration(quote.days)}</span>
      </div>
    </div>
  )
}

type Feedback = { vehicle?: string; phone?: string; submit?: string }
type BookingProps = { quote?: Estimate; close: () => void }

export function Booking({ quote, close }: BookingProps) {
  const [phone, setPhone] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [errors, setErrors] = useState<Feedback>({})
  const [state, setState] = useState<'ready' | 'pending' | 'sent'>('ready')
  const phoneInput = useRef<HTMLInputElement>(null)
  const carInput = useRef<HTMLInputElement>(null)
  const done = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (state === 'sent') done.current?.focus()
  }, [state])

  function mask(event: ChangeEvent<HTMLInputElement>) {
    const field = event.currentTarget
    const raw = field.value
    let value = digits(raw)
    let offset = digits(raw.slice(0, field.selectionStart ?? raw.length)).length
    const kind = (event.nativeEvent as InputEvent).inputType
    // Backspace and Delete also work when the caret is next to a separator.
    if (kind?.startsWith('delete') && value === digits(phone)) {
      if (kind === 'deleteContentBackward') offset = Math.max(0, offset - 1)
      value = value.slice(0, offset) + value.slice(offset + 1)
    }
    const nationalNumber = value.length === 10 && !raw.startsWith('+') && kind === 'insertFromPaste'
    if (value && (nationalNumber || !/^[78]/.test(value))) { value = '7' + value; offset++ }
    const masked = formatPhone(value)
    const caret = caretAfterDigits(masked, offset)
    setPhone(masked)
    setErrors({ ...errors, phone: undefined, submit: undefined })
    requestAnimationFrame(() => {
      if (field.value === masked) field.setSelectionRange(caret, caret)
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state !== 'ready') return
    const normalized = '+' + digits(phone)
    const feedback: Feedback = {}
    if (!validPhone(normalized)) feedback.phone = 'Проверьте номер. После +7 нужны 10 цифр.'
    if (!validCar(vehicle)) feedback.vehicle = 'Укажите марку автомобиля, например BMW.'
    setErrors(feedback)
    if (feedback.phone || feedback.vehicle) {
      const field = feedback.phone ? phoneInput : carInput
      field.current?.focus()
      return
    }

    if (demo) {
      setState('sent')
      return
    }

    setState('pending')
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalized,
          vehicle: vehicle.trim(),
          selection: quote && { car: quote.car, items: quote.items },
        }),
        signal: AbortSignal.timeout(12000),
      })
      if (response.status !== 201 || !(await response.json()).ok) throw new Error()
      setState('sent')
    } catch {
      setState('ready')
      setErrors({ submit: 'Заявку не удалось отправить. Проверьте соединение и попробуйте ещё раз.' })
    }
  }

  if (state === 'sent') {
    return (
      <motion.div className="dialog-inset success" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Check size={52} className="mb-6 text-accent" strokeWidth={1.5} aria-hidden="true" />
        <h2 className="display" id="dialog-title" tabIndex={-1} ref={done}>Заявка принята</h2>
        <p className="dialog-description" role="status">
          {demo ? 'Это демонстрация. Данные не отправлены, время в студии не забронировано.' :
            <>Позвоним на номер {phone}, чтобы обсудить работы и выбрать удобное время.</>}
        </p>
        <button type="button" className="action" onClick={close}>Готово <Arrow /></button>
      </motion.div>
    )
  }

  const busy = state === 'pending'
  return (
    <div className="dialog-inset">
      <h2 className="display" id="dialog-title">Запись в студию</h2>
      <p className="dialog-description">
        {demo ? 'Демоверсия. Введите тестовый номер и марку автомобиля. Данные останутся в этом окне.' :
          'Оставьте номер. Перезвоним, уточним детали и согласуем время.'}
      </p>
      {quote && <QuoteSummary quote={quote} />}
      <form className="booking-form" onSubmit={submit} noValidate aria-busy={busy}>
        <label>
          Телефон
          <input ref={phoneInput} name="phone" type="tel" inputMode="tel" autoComplete={demo ? 'off' : 'tel'}
            value={phone} onChange={mask} required readOnly={busy} placeholder="+7 (___) ___-__-__"
            aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-error' : undefined} />
          {errors.phone && <span className="field-error" id="phone-error">{errors.phone}</span>}
        </label>
        <label>
          Марка автомобиля
          <input ref={carInput} name="vehicle" autoComplete="off" maxLength={60}
            value={vehicle} onChange={event => {
              setVehicle(event.target.value)
              setErrors({ ...errors, vehicle: undefined, submit: undefined })
            }}
            required readOnly={busy} placeholder="Например, BMW M4"
            aria-invalid={!!errors.vehicle} aria-describedby={errors.vehicle ? 'vehicle-error' : undefined} />
          {errors.vehicle && <span className="field-error" id="vehicle-error">{errors.vehicle}</span>}
        </label>
        {errors.submit && <p className="field-error" role="alert">{errors.submit}</p>}
        <button type="submit" className="action" disabled={busy}>
          {busy ? <>Отправляем <LoaderCircle className="animate-spin" strokeWidth={1.5} aria-hidden="true" /></> :
            <>{demo ? 'Проверить заявку' : 'Отправить заявку'} <Arrow /></>}
        </button>
      </form>
    </div>
  )
}

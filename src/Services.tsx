import { useId } from 'react'
import type { Service } from './estimate'
import { duration, money, services } from './estimate'
import { Arrow, Index, Reveal } from './ui'
import { photo } from './images'

const catalog = [
  {
    id: 'zones', title: 'Защитная плёнка', src: photo('service-ppf'), position: '48% 55%',
    alt: 'Мастер укладывает прозрачную плёнку на капот Porsche',
    description: 'Полиуретан берёт на себя удары мелких камней и царапины от веток. Можно закрыть только зоны риска — передний бампер, капот, крылья и зеркала — или оклеить весь кузов.',
  },
  {
    id: 'ceramic', title: 'Керамика', src: photo('service-ceramic'), position: '50% 40%',
    alt: 'Капли воды на тёмном лаке Ferrari',
    description: 'Готовим лак и наносим три слоя керамики с выдержкой между ними. Вода собирается в капли и быстрее стекает с кузова, а дорожную грязь легче смыть.',
  },
  {
    id: 'polish', title: 'Полировка', src: photo('service-polish'), position: '36% 35%',
    alt: 'Мастер полирует глянцевую панель кузова',
    description: 'Измеряем толщину покрытия и подбираем пасту на тестовом участке. Убираем мелкие круговые царапины и мутную дымку. Глубокие повреждения обсуждаем отдельно, чтобы сохранить лак.',
  },
  {
    id: 'interior', title: 'Детейлинг салона', src: photo('service-interior'), position: '54% 50%',
    alt: 'Чёрные спортивные сиденья GTS из кожи и алькантары',
    description: 'Отдельно подбираем средства для кожи, алькантары и пластика. Очищаем швы, перфорацию, ковролин и ремни. После сушки возвращаем коже матовую фактуру и наносим защитный состав.',
  },
] as const

export type Card = typeof catalog[number]

export function Services({ show }: { show: (card: Card) => void }) {
  return (
    <section className="frame py-24 lg:py-36" id="services" aria-labelledby="services-title" tabIndex={-1}>
      <Reveal className="section-heading">
        <Index number="01">Услуги</Index>
        <h2 className="display" id="services-title">Кузов и салон</h2>
      </Reveal>
      <div className="grid gap-3 md:grid-cols-12 lg:gap-5">
        {catalog.map((card, i) => (
          <Reveal key={card.id} className={i === 0 || i === 3 ? 'md:col-span-7' : 'md:col-span-5'}>
            <button type="button" className="service-card group" onClick={() => show(card)} aria-haspopup="dialog">
              <img src={card.src} alt={card.alt} width="1600" height="1200" loading="lazy"
                style={{ objectPosition: card.position }} />
              <span className="card-top">
                <span className="mono" aria-hidden="true">0{i + 1}</span>
                <span className="round-arrow"><Arrow size={22} /></span>
              </span>
              <span className="card-bottom">
                <span className="card-title display">{card.title}</span>
                <span className="card-price">от {money(services[card.id].price)}</span>
              </span>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

export function ServiceDetails({ card, select }: { card: Card; select: (id: Service) => void }) {
  const hint = useId()
  const options: Service[] = card.id === 'zones' ? ['zones', 'full'] : [card.id]
  return (
    <>
      <img className="detail-photo" src={card.src} alt={card.alt} style={{ objectPosition: card.position }} />
      <div className="dialog-inset">
        <h2 className="display" id="dialog-title">{card.title}</h2>
        <p className="dialog-description">{card.description}</p>
        <div className="detail-rates">
          {options.map(id => (
            <div key={id} className="flex items-center justify-between gap-5">
              <span>{services[id].name}</span>
              <span className="shrink-0 text-right font-mono">
                от {money(services[id].price)}<br />
                <span className="text-muted">{duration(services[id].days)}</span>
              </span>
            </div>
          ))}
        </div>
        <span className="sr-only" id={hint}>Открыть калькулятор с выбранной услугой</span>
        <button type="button" className="action" onClick={() => select(card.id)} aria-describedby={hint}>
          Рассчитать стоимость <Arrow />
        </button>
      </div>
    </>
  )
}

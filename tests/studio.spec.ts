import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function open(page: Page) {
  await page.goto('/')
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('.loader')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
}

async function arrived(page: Page, id: string) {
  await expect(page).toHaveURL(new RegExp('#' + id + '$'))
  // Focus is transferred by Lenis onComplete, after the last fractional scroll step.
  await expect(page.locator('#' + id)).toBeFocused()
  await expect.poll(async () => Math.abs((await page.locator('#' + id).boundingBox())!.y)).toBeLessThan(2)
}

test('Прелоадер, метаданные, шрифты и только семь локальных изображений', async ({ page }) => {
  const failures: string[] = []
  page.on('response', r => { if (!r.ok() && r.status() !== 304) failures.push(r.url()) })
  page.on('pageerror', e => failures.push(e.message))
  page.on('request', r => { if (!r.url().startsWith('http://127.0.0.1:4189/')) failures.push(r.url()) })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.loader')).toBeVisible()
  await expect(page.locator('.loader-number')).toHaveText(/^\d{3}%$/)
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 2500 })
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  for (const tag of ['title','description','type','locale','image']) {
    await expect(page.locator(`meta[property="og:${tag}"]`)).toHaveAttribute('content', /.+/)
  }
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content','ru_RU')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https?:\/\/[^/]+\/images\/hero\.webp$/)
  const files = await page.locator('img').evaluateAll(async images => Promise.all(images.map(async img => {
    if (!(img instanceof HTMLImageElement)) throw new Error('Ожидалось изображение')
    img.loading = 'eager'
    await img.decode()
    return img.getAttribute('src')
  })))
  expect(files.sort()).toEqual(['after','before','hero','service-ceramic','service-interior','service-polish','service-ppf'].map(n => '/images/' + n + '.webp'))
  await page.evaluate(() => document.fonts.ready)
  const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))
  for (const family of ['Manrope','Unbounded','JetBrains Mono']) expect(fonts.some(name => name.includes(family))).toBeTruthy()
  expect(failures).toEqual([])
})

test('Прямая ссылка открывает нужный раздел после загрузки шрифтов', async ({ page }) => {
  await page.goto('/#calculator')
  await arrived(page, 'calculator')
  await page.locator('header .logo').click()
  await arrived(page, 'top')
  await page.goBack()
  await expect.poll(async () => Math.abs((await page.locator('#calculator').boundingBox())!.y)).toBeLessThan(2)
})

test('Сетка и совпадение обоих кадров от 360 до 3440 px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const sizes: [number, number][] = [
    [360, 689], [375, 667], [390, 844], [412, 732], [430, 932], [600, 800], [667, 375], [768,1024], [844,390],
    [915,412], [1024,768], [1280,720], [1366,768], [1440,900], [1920,1080], [2560,1440], [3440,1440],
  ]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const info = await page.evaluate(() => {
      const get = (s: string) => document.querySelector(s)!
      const box = (s: string) => get(s).getBoundingClientRect()
      const photo = (selector: string) => [
        ...Object.values(box(selector).toJSON()),
        getComputedStyle(get(selector)).objectFit, getComputedStyle(get(selector)).objectPosition,
      ]
      const root = document.documentElement
      return {
        scroll: root.scrollWidth - root.clientWidth,
        heroHeight: box('.hero').height,
        headerClear: box('.hero-eyebrow').top >= box('header').bottom - 1,
        titleClear: box('h1').right <= innerWidth && box('h1').bottom < box('.hero-bottom p').top,
        buttonClear: box('.hero-action').bottom < box('.materials').top && box('.hero-action').right < box('.scroll-hint').left,
        before: photo('.comparison .before'),
        after: photo('.comparison img:first-child'),
      }
    })
    expect(info.scroll, String(width)).toBeLessThanOrEqual(0)
    expect(info.heroHeight, String(width)).toBe(height)
    expect(info.headerClear && info.titleClear && info.buttonClear, JSON.stringify({ width,...info })).toBe(true)
    expect(info.before).toEqual(info.after)
  }
  await expect(page.locator('.marquee')).toHaveCSS('animation-name','none')
})

test('Сравнение мышью и клавиатурой с неподвижной геометрией', async ({ page }) => {
  await open(page)
  await page.getByRole('link', { name: 'Результат' }).click()
  await arrived(page, 'result')
  const slider = page.getByRole('slider')
  const {x, y, width, height} = (await slider.boundingBox())!
  const before = slider.locator('img.before')
  const after = slider.locator('img:first-child')
  const initial = await before.boundingBox()
  expect(await after.boundingBox()).toEqual(initial)
  await page.mouse.move(x+width/2, y+height/2)
  await page.mouse.down()
  await page.mouse.move(x+width*.22, y+height/2, { steps: 18 })
  await expect(slider).toHaveAttribute('aria-valuenow','22')
  await page.mouse.move(x+width*.85, y+height/2, { steps: 25 })
  await page.mouse.up()
  await expect(slider).toHaveAttribute('aria-valuenow','85')
  expect(await before.boundingBox()).toEqual(initial)
  expect(await after.boundingBox()).toEqual(initial)
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuenow','0')
  await slider.press('PageUp')
  await slider.press('ArrowLeft')
  await expect(slider).toHaveAttribute('aria-valuenow','9')
  await slider.press('End')
  await expect(slider).toHaveAttribute('aria-valuenow','100')
})

test('Переход из карточки, пересчёт, защита от двойной оплаты и сброс', async ({ page }) => {
  await open(page)
  await page.locator('.scroll-hint').click()
  await arrived(page,'services')
  await page.locator('.service-card').first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button',{name:'Рассчитать стоимость'}).click()
  await arrived(page,'calculator')
  const price = page.locator('.quote-amount')
  await expect(price).toHaveText('75 000 ₽')
  await page.getByText('Кроссовер / Внедорожник', { exact:true }).click()
  await expect(price).toHaveText('90 000 ₽')
  await page.getByText('Полиуретан целиком', { exact:true }).click()
  await expect(page.locator('input[value="zones"]')).not.toBeChecked()
  await expect(price).toHaveText('264 000 ₽')
  await expect(page.locator('.quote-days')).toContainText('6 дней')
  await page.getByText('Антихром', {exact:true}).click()
  await page.getByText('Спорткар / Суперкар', {exact:true}).click()
  await expect(price).toHaveText('333 200 ₽')
  await page.getByRole('button', {name:'Сбросить'}).click()
  await expect(price).toHaveText('0 ₽')
  await expect(page.locator('.quote .action')).toBeDisabled()
})

test('Обычная запись, маска телефона, ошибки, повтор и сохранение', async ({ page }) => {
  await open(page)
  const button = page.locator('header .head-book')
  await button.click()
  const modal = page.getByRole('dialog')
  await expect(modal.locator('.booking-quote')).toHaveCount(0)
  const send = modal.getByRole('button',{name:'Отправить заявку'})
  await send.click()
  await expect(modal.locator('.field-error')).toHaveCount(2)
  const phone = modal.locator('input[name=phone]')
  await phone.pressSequentially('89001234567')
  await expect(phone).toHaveValue('+7 (900) 123-45-67')
  await phone.press('Backspace')
  await expect(phone).toHaveValue('+7 (900) 123-45-6')
  await phone.press('7')
  await modal.locator('input[name=vehicle]').fill('BMW M4')
  await page.route('**/api/bookings', route=>route.fulfill({ status:503 }),{times:1})
  await send.click()
  await expect(modal.getByRole('alert')).toBeVisible()
  await expect(phone).toHaveValue('+7 (900) 123-45-67')
  const response = page.waitForResponse('**/api/bookings')
  await send.click()
  const res = await response
  expect(res.status()).toBe(201)
  await expect(modal.locator('h2')).toHaveText('Заявка принята')
  const data = await readFile('test-results/bookings/bookings.ndjson','utf-8')
  expect(data).toContain((await res.json()).id)
  await modal.getByRole('button',{name:'Готово'}).click()
  await expect(modal).toHaveCount(0)
  await button.click()
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(button).toBeFocused()
})

test('Сервер отклоняет неверный ввод, стоимость считает заново', async ({ request }) => {
  const post = (data: unknown) => request.post('/api/bookings', {data})
  const contact = { phone: '+79001234567', vehicle: 'BMW' }
  for(const selection of [{car:'unknown', items:['full']}, {car:'suv', items:['full','zones']}, {car:'suv', items:['trim','trim']}, {car:'sport',items:['x']}]) {
    expect((await post({...contact,selection})).status()).toBe(422)
  }
  expect((await post({...contact,phone:'1234'})).status()).toBe(422)
  const result = await post({...contact,selection:{car:'suv', items:['polish','trim'], total:1}})
  expect(result.status()).toBe(201)
  const {id} = await result.json()
  const saved = await readFile('test-results/bookings/bookings.ndjson','utf-8')
  const row = saved.trim().split('\n').map(line=>JSON.parse(line)).find(item=>item.id===id)
  expect(row.estimate.total).toBe(51_600)
  expect((await request.get('/.data/bookings.ndjson')).status()).toBe(404)
  expect((await request.get('/test-results/bookings/bookings.ndjson')).status()).toBe(404)
})

test.describe('Мобильная версия', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('Бургер, горизонтальный жест и вертикальная прокрутка на фото', async ({ page }) => {
    await open(page)
    await page.getByRole('button',{name:'Открыть меню'}).tap()
    await page.getByRole('dialog').getByRole('link',{name:/Результат/}).tap()
    await arrived(page,'result')
    const slider = page.getByRole('slider')
    await expect(slider).toHaveCSS('touch-action','pan-y')
    const session = await page.context().newCDPSession(page)
    const {x,y,width,height} = (await slider.boundingBox())!
    async function drag(from: number, to: number, dy: number) {
      const points = (t: number) => [{x: x+width*(from+(to-from)*t), y:y+height/2+dy*t}]
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(0)})
      for(let k=1; k<=12; k++) await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(k/12)})
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    const start = await page.evaluate(()=>scrollY)
    await drag(.5,.8,1)
    await expect(slider).toHaveAttribute('aria-valuenow','80')
    expect(await page.evaluate(()=>scrollY)).toBe(start)
    await drag(.4,.4,-135)
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(start+60)
    await expect(slider).toHaveAttribute('aria-valuenow','80')
  })

  test('Расчёт попадает в заявку, обычная запись не наследует выбранный пакет', async ({ page }) => {
    await open(page)
    await page.locator('.hero-action').tap()
    await arrived(page,'calculator')
    await page.getByText('Кроссовер / Внедорожник', { exact:true }).tap()
    await expect(page.locator('.compact-quote')).toContainText('66 000 ₽')
    await page.getByText('Антихром', {exact:true}).tap()
    await expect(page.locator('.quote-amount')).toHaveText('87 600 ₽')
    await page.locator('.quote .action').tap()
    const modal = page.getByRole('dialog')
    for (const text of ['Кроссовер / Внедорожник','Антихром','Керамика 3 слоя','Восстановительная полировка','87 600 ₽','5 дней']) {
      await expect(modal).toContainText(text)
    }
    await modal.locator('input[name=phone]').fill('+7 (900) 123-45-67')
    await modal.locator('input[name=vehicle]').fill('Тестовый автомобиль')
    const response = page.waitForResponse('**/api/bookings')
    await modal.locator('button[type=submit]').tap()
    const res = await response
    expect(res.request().postDataJSON().selection).toEqual({car:'suv',items:['ceramic','polish','trim']})
    await expect(modal.locator('h2')).toHaveText('Заявка принята')
    await modal.locator('.close').tap()
    await page.locator('header .head-book').tap()
    await expect(modal.locator('.booking-quote')).toHaveCount(0)
    await page.touchscreen.tap(5, 5)
    await expect(modal).toHaveCount(0)
  })
})

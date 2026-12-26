import { chromium, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const live = 'https://pisyabobra32.github.io/monolith-preview-mjprpf/'
const locations = {
  offline: pathToFileURL(path.resolve('delivery-monolith/MONOLITH-site.html')).href,
  live,
}
const targets = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(locations)
const folder = 'test-results/preview'
await mkdir(folder, {recursive:true})
const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'})
try {
  for (const target of targets) {
    const url = locations[target]
    assert.ok(url)
    const offline = target === 'offline'
    for (const [width, height] of [[1440,900],[390,844]]) {
      const mobile = width === 390
      const tag = target + '-' + width
      const context = await browser.newContext({
        viewport:{width,height}, isMobile: mobile, hasTouch: mobile, locale:'ru-RU',
        deviceScaleFactor: mobile ? 2 : 1, offline,
      })
      const page = await context.newPage()
      const errors = []
      const requests = []
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,200)) })
      page.on('pageerror', e => errors.push(e.message))
      page.on('requestfailed', req => errors.push([req.url().slice(0,100),req.failure()?.errorText]))
      page.on('response', r => {if (r.status()>=400) errors.push([r.status(),r.url().slice(0,100)])})
      page.on('request', req => {
        if(req.url().startsWith('data:')) return
        requests.push([req.method(),req.url()])
        if(req.method() !== 'GET' || (offline ? req.url() !== url : !req.url().startsWith(url))) errors.push(req.url().slice(0,100))
      })
      const click = loc => mobile ? loc.tap() : loc.click()
      const shot = name => page.screenshot({path:folder + '/' + tag + '-' + name + '.png'})
      try {
        const response = await page.goto(url, {waitUntil:'domcontentloaded',timeout:45000})
        if(!offline) {
          assert.equal(response.status(),200)
          assert.equal(page.url(), live)
          await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content',live+'images/hero.webp')
          await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content',live)
          const robots = await context.request.get(live+'robots.txt')
          assert.equal(robots.status(),200)
          assert.equal((await robots.text()).trim().replaceAll('\r',''),'User-agent: *\nDisallow: /')
        } else {
          assert.equal(await page.locator('script[type=module],script[src],link[rel=stylesheet]').count(),0)
          assert.equal(await page.locator('script').count(),1)
        }
        await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow')
        await expect(page.locator('h1')).toBeVisible({timeout:15000})
        await expect(page.locator('.loader')).toHaveCount(0)
        const info = await page.evaluate(async () => {
          const imgs = await Promise.all([...document.images].map(async img=>{
            img.loading='eager'
            await img.decode()
            return [img.currentSrc.slice(0,100),img.naturalWidth,img.naturalHeight]
          }))
          await document.fonts.ready
          return {
            imgs, fonts:[...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family))],
            overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
          }
        })
        assert.equal(info.imgs.length,7)
        assert.ok(info.imgs.every(([src,w,h])=>w>0&&h>0&&src.startsWith(offline?'data:image/webp;base64,':url+'images/')))
        assert.equal(info.overflow,0)
        assert.equal(info.fonts.length,3)
        await shot('hero')
        const go = async (id, name) => {
          if(mobile) await page.locator('.burger').tap()
          await click(page.locator(mobile?'.menu-links':'.primary-nav').getByRole('link',{name}))
          await expect(page.locator('#'+id)).toBeFocused({timeout:6000})
        }
        await go('services','Услуги')
        await click(page.locator('.service-card').first())
        await expect(page.locator('dialog .detail-photo')).toBeVisible()
        await click(page.locator('dialog .close'))
        await go('result','Результат')
        const slider = page.getByRole('slider')
        const {x,y,width:w,height:h} = await slider.boundingBox()
        const point = i => ({x:x+w*(0.5+0.29*i/18),y:y+h*.45})
        const cdp = await context.newCDPSession(page)
        if(mobile) {
          await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(0)]})
          for(let i=1;i<=18;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(i)]})
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        } else {
          await page.mouse.move(point(0).x,point(0).y)
          await page.mouse.down()
          await page.mouse.move(point(18).x,point(18).y,{steps:18})
          await page.mouse.up()
        }
        await expect(slider).toHaveAttribute('aria-valuenow','79')
        assert.deepEqual(await slider.locator('img').first().boundingBox(),await slider.locator('img').last().boundingBox())
        await shot('slider')
        await go('calculator','Расчёт')
        await expect(page.locator('.quote-amount')).toHaveText('55 000 ₽')
        await click(page.getByText('Кроссовер / Внедорожник',{exact:true}))
        await expect(page.locator('.quote-amount')).toHaveText('66 000 ₽')
        await click(page.getByText('Полиуретан целиком',{exact:true}))
        await expect(page.locator('.quote-amount')).toHaveText('330 000 ₽')
        await expect(page.locator('.quote-days')).toContainText('9 дней')
        await shot('calculator')
        await click(page.locator('.quote .action'))
        const modal = page.locator('dialog')
        await expect(modal).toContainText('330 000 ₽')
        await click(modal.locator('[type=submit]'))
        await expect(modal.locator('.field-error')).toHaveCount(2)
        await modal.locator('input[name=phone]').fill('89000000000')
        await expect(modal.locator('input[name=phone]')).toHaveValue('+7 (900) 000-00-00')
        await modal.locator('input[name=vehicle]').fill('BMW M4')
        await click(modal.locator('[type=submit]'))
        await expect(modal).toContainText('Заявка принята')
        await expect(modal).toContainText('Данные не отправлены')
        await expect(modal.locator('.success')).toHaveCSS('opacity','1')
        await shot('success')
        await click(modal.locator('.close'))
        await expect(modal).toHaveCount(0)
        assert.deepEqual(errors,[])
        const report = {url,status:response?.status(),width,height,...info,slider:79,totals:[55000,66000,330000],days:9,requests,errors}
        await writeFile(folder+'/'+tag+'.json',JSON.stringify(report,null,2))
        console.log(tag, report.status, info.imgs.length, 'images decoded,', info.fonts.length, 'fonts, 50→79%, 55k→330k, modal OK,', errors.length, 'errors')
      }catch(error) {
        console.error(tag,errors)
        await shot('problem').catch(()=>{})
        throw error
      } finally {await context.close()}
    }
  }
} finally {await browser.close()}

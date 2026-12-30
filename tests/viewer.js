import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { unzipSync } from 'fflate'

// Run against `npx vite preview`, not the dev server, to catch missing assets.
const base = process.env.BASE_URL || 'http://localhost:4173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox','--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport:{width:1440,height:970} })
const errors = []
page.on('pageerror', e=>errors.push(e.message))
page.on('response', r=>{ if(r.status()>=400) errors.push(r.url()) })
const capture = async name => {
  if(process.env.CAPTURES) await page.screenshot({path:`${process.env.CAPTURES}/${name}.png`})
}
try {
  await page.goto(base)
  await page.waitForSelector('#loading',{state:'hidden'})
  const first = await page.locator('#time').textContent()
  await page.waitForFunction(v=>document.querySelector('#time').textContent!==v,first)
  await page.click('#play')
  for(const [t,index] of [[1,'01'],[4,'02'],[8,'03'],[11,'04'],[14,'05']]) {
    await page.locator('#seek').evaluate((el,n)=>{ el.value=n; el.dispatchEvent(new Event('input')) },t)
    await page.waitForFunction(v=>document.querySelector('#caption').textContent.startsWith(v),index)
    if(t===8) await capture('cart_cutaway')
  }
  await page.click('[data-mode=jets]')
  await capture('cart_joints')
  await page.mouse.move(720,495)
  await page.waitForSelector('#tip',{timeout:5000})
  assert.match(await page.locator('#tip').textContent(),/^\d{3} · /)
  await page.click('#explode')
  assert.equal(await page.locator('#explode').textContent(),'Mate joints')
  await capture('cart_exploded')
  await page.click('[data-mode=cyclone]')
  assert.equal(await page.locator('#explode').textContent(),'Assemble sections')
  await capture('cyclone_sections')
  await page.click('#explode')
  assert.equal(await page.locator('#explode').textContent(),'Separate sections')
  await capture('cyclone_assembled')
  await page.click('[data-mode=service]')
  await capture('cart_service')
  await page.click('[data-mode=full]')
  await page.mouse.move(680,490)
  await page.mouse.down()
  await page.mouse.move(800,560,{steps:4})
  await page.mouse.up()
  await page.mouse.wheel(0,-180)
  await page.click('#home')
  await page.click('#layers')
  await page.getByText('12 in grid').click()
  await page.click('#parts')
  const files=await page.locator('#panel a[download]').evaluateAll(items=>items.map(el=>el.href))
  const archive=unzipSync(await (await page.request.get(new URL('/model/leafire-cart.zip',base).href)).body())
  assert.equal(files.length,Object.keys(archive).filter(k=>/^(stl|gaskets)\//.test(k)).length+1)
  assert.deepEqual(Buffer.from(archive['public/guide/index.html']),readFileSync('dist/guide/index.html'))
  for(const url of files) {
    const file=url.split('/').pop()
    const bytes=await (await page.request.get(url)).body()
    const dir=file.endsWith('stl')?'stl/':file.endsWith('svg')?'gaskets/':''
    assert.deepEqual(bytes,Buffer.from(archive[dir+file]))
  }
  await page.click('#close')
  await page.setViewportSize({ width:390,height:844 })
  await capture('cart_mobile')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await page.setViewportSize({width:1440,height:970})
  const nav=await page.locator('nav a').evaluateAll(links=>links.map(el=>el.href))
  assert.equal(nav.length,4)
  for(const link of nav) {
    await page.goto(link)
    const local=await page.evaluate(()=>Array.from(document.querySelectorAll('a[href],img[src],script[src],link[rel=stylesheet]'),
      el=>el.href || el.src).filter(url=>url.startsWith(location.origin)))
    for(const url of new Set(local)) {
      const {pathname,hash}=new URL(url)
      const file=`dist${pathname.endsWith('/')?pathname+'index.html':pathname}`
      assert.ok(existsSync(file),`Missing ${url}`)
      if(pathname==='/line/index.html' && hash==='#pour') {
        await page.goto(url)
        await page.waitForSelector('#adjust',{timeout:5000})
      } else if(hash && hash!=='#' && file.endsWith('.html')) {
        assert.ok(readFileSync(file,'utf8').includes(`id="${hash.slice(1)}"`),url)
      }
      if(!hash) {
        const response=await page.request.get(url)
        assert.equal(response.status(),200,url)
        assert.ok((await response.body()).length>0,url)
      }
    }
    console.log(`${link}: ${local.length} local links and assets`)
  }
  assert.deepEqual(errors,[])
  console.log(`Verified five animation stages, hover, camera, service, joints, mobile layout and ${files.length} BOM/part downloads`)
} finally {
  await browser.close()
}

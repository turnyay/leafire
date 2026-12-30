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
  assert.match(await page.innerText('#heading'),/Ø112 LID TEMPLATE OBSOLETE/)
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
  const files=new Set()
  const menu=key=>page.click(`#shop-tabs a[href="/?shop=${key}"]`)
  const pick=key=>page.click(`[data-key="${key}"] .pick`)
  const downloads=async()=>{
    for(const url of await page.locator('#inventory a[download]').evaluateAll(items=>items.map(el=>el.href))) files.add(url)
  }
  const count=()=>page.locator('.entry').count()
  await page.waitForSelector('.entry')
  assert.equal(await count(),148)
  await downloads()
  await page.fill('#search','135')
  await pick('135')
  assert.match(await page.innerText('#details'),/790 × 490 × 26/)
  await page.click('#context')
  await capture('shelf_location')
  await page.click('#details a[href="/?shop=make&item=shelf"]')
  await downloads()
  await page.click('#drawing')
  await page.locator('#paper img').evaluate(img=>img.decode())
  await capture('shelf_plan')
  await pick('disk')
  await page.click('#drawing')
  await page.locator('#paper img').evaluate(img=>img.decode())
  assert.match(await page.innerText('#details'),/Ø150 through/)
  await capture('lid_stack')
  await pick('plate-seal')
  assert.match(await page.innerText('.quantity'),/^2 /)
  assert.match(await page.getAttribute('#details a[download]','href'),/plate-seal-v3.svg/)
  assert.ok(!await page.locator('a[href$="/plate-seal.svg"]').count())
  await pick('cone-low-seals')
  assert.match(await page.innerText('.quantity'),/^4 /)
  await menu('print')
  await downloads()
  assert.equal(await count(),26)
  assert.equal(await page.locator('#items a[download]').count(),26)
  assert.equal(await page.isVisible('#context'),false) // gauge is not installed
  await page.selectOption('#group','cyclone')
  assert.equal(await count(),15)
  await pick('scroll-3')
  assert.match(await page.innerText('#details'),/quadrant 3/)
  await capture('individual_print')
  await page.click('#details a[href="/?shop=parts&item=033"]')
  assert.match(await page.innerText('#details'),/BOM 033/i)
  await menu('buy')
  await downloads()
  await page.selectOption('#group','Wood screws')
  await pick('shelf-screws')
  assert.match(await page.innerText('#details'),/5 × 55 mm/)
  await capture('shelf_fasteners')
  await page.selectOption('#group','')
  await page.fill('#search','M5 × 25')
  await pick('course-bolts')
  assert.match(await page.innerText('.quantity'),/^68 /)
  await capture('hardware')
  await page.fill('#search','chocks')
  await pick('chocks')
  assert.match(await page.innerText('#view-note'),/not modeled/)
  const archive=unzipSync(await (await page.request.get(new URL('/model/leafire-cart.zip',base).href)).body())
  assert.equal(files.size,Object.keys(archive).filter(k=>/^(stl|gaskets|drawings)\/|\.csv$/.test(k)).length)
  assert.deepEqual(Buffer.from(archive['public/guide/index.html']),readFileSync('dist/guide/index.html'))
  for(const url of files) {
    const file=url.split('/').pop()
    const bytes=await (await page.request.get(url)).body()
    const dir=file.endsWith('stl')?'stl/':file.startsWith('cut-')?'drawings/':file.endsWith('svg')?'gaskets/':''
    assert.deepEqual(bytes,Buffer.from(archive[dir+file]))
  }
  await page.click('#back')
  await page.setViewportSize({ width:390,height:844 })
  await capture('cart_mobile')
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
  await menu('make')
  await page.click('#browse')
  await pick('brace')
  await page.click('#drawing')
  await page.locator('#paper img').evaluate(img=>img.decode())
  await capture('mobile_brace')
  await page.reload()
  await page.waitForSelector('#details h2')
  assert.match(await page.innerText('#details h2'),/knee braces/i)
  await menu('print')
  await page.click('#browse')
  await pick('collar-2')
  assert.match(await page.getAttribute('#details a[download]','href'),/collar-2.stl/)
  assert.equal(await page.isVisible('#items'),false)
  await capture('mobile_print')
  for (const width of [320,390,768,860,1024]) {
    await page.setViewportSize({width,height:800})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    assert.ok(await page.locator('canvas').evaluate(c=>c.clientWidth>220 && c.clientHeight>=300))
  }
  await page.click('#back')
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
  console.log(`Verified animation, camera, service, joints, linked workshop, mobile layout and ${files.size} downloads`)
} finally {
  await browser.close()
}

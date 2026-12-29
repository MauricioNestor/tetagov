'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),C=require('../web/core.js');
(async()=>{
 const html=fs.readFileSync(path.resolve(__dirname,'../dist/pages/index.html'));
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const url='http://127.0.0.1:'+server.address().port,date=C.localDate(),items=[{id:'a',kind:'cargo',title:'Merendeiro',city:'Cascavel',uf:'PR',date,url:'https://example.com/a',salary:2800,hours:40,fee:0,requirements:{complete:true,education:'fundamental'}},{id:'b',title:'Analista de Sistemas',city:'Foz do Iguaçu',uf:'PR',date,url:'https://example.com/b',salary:5000,kind:'cargo',requirements:{complete:false}},{id:'c',title:'Assistente Administrativo',city:'Paranaguá',uf:'PR',date,url:'https://example.com/c',kind:'publication',requirements:{complete:false}}];
  // Reproduce a full real-world daily feed; a three-card fixture alone cannot catch row compression.
  for(let i=0;i<291;i++)items.push({id:'extra-'+i,title:'Publicação de teste '+i,city:'Cascavel',uf:'PR',date,url:'https://example.com/extra/'+i,kind:'publication',requirements:{complete:false}});
  const page=await browser.newPage({viewport:{width:1303,height:665}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://raw.githubusercontent.com/**',r=>r.fulfill({json:{schemaVersion:1,date,items},headers:{'access-control-allow-origin':'*'}}));
  await page.route('https://editaisdobrasil.com/**',r=>r.fulfill({json:[],headers:{'access-control-allow-origin':'*'}}));
  await page.goto(url);await page.getByText('Merendeiro',{exact:true}).waitFor();assert.equal(await page.locator('.job').count(),294);
  const desktop=await page.evaluate(()=>({columns:getComputedStyle(document.querySelector('.shell')).gridTemplateColumns,grid:getComputedStyle(document.querySelector('.main')).gridTemplateColumns,wide:document.documentElement.scrollWidth<=innerWidth}));
  assert.match(desktop.columns,/222px/);assert.equal(desktop.grid.split(' ').length,2);assert.equal(desktop.wide,true);
  const geometry=await page.evaluate(()=>{const main=document.querySelector('.main'),cards=[...main.querySelectorAll('.job')];return {rows:cards.map(card=>({height:card.getBoundingClientRect().height,content:card.querySelector('.jobsummary').getBoundingClientRect().height,footer:card.querySelector('.jobfooter').getBoundingClientRect().height,scroll:card.scrollHeight,client:card.clientHeight})),scrollable:main.scrollHeight>main.clientHeight};});
  assert.equal(geometry.scrollable,true);assert.ok(geometry.rows.every(r=>r.height>=100&&r.content>=50&&r.footer>=25&&r.scroll<=r.client+2),'Cards não podem colapsar ou ocultar conteúdo.');
  await page.locator('#desktopSearch').fill('foz iguacu');assert.equal(await page.locator('.job').count(),1);assert.match(await page.locator('.job h3').innerText(),/Analista/);
  await page.locator('#desktopSearch').fill('');await page.locator('.jobsummary').first().click();assert.equal(await page.locator('.details').count(),1);
  await page.locator('.jobfooter [data-act="favorite"]').first().click();await page.locator('#navSaved').click();assert.equal(await page.locator('.job').count(),1);
  await page.locator('#navSettings').click();assert.equal(await page.locator('#desktopSearchWrap').isVisible(),false);
  await page.locator('#navFeed').click();await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(await page.locator('#desktopSearchWrap').isVisible(),true);assert.deepEqual(errors,[]);
  console.log('Desktop 1303px com 294 cards e mobile 390px: feed, busca, detalhes, favoritos e configurações OK.');
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

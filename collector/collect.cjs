'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),C=require('../web/core.js');
const E=require('./enrich.cjs');
const publicMode=process.env.TETAGOV_PUBLIC==='1';
const BASE=__dirname,config=JSON.parse(fs.readFileSync(path.join(BASE,'config.json'),'utf8')),root=path.resolve(process.env.TETAGOV_OUTPUT||path.join(BASE,'out'));
const digest=s=>crypto.createHash('sha256').update(String(s)).digest('hex').slice(0,24);
const strip=h=>String(h||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;|&#160;/g,' ').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,x)=>{const n=Number(x);return n<=0x10ffff?String.fromCodePoint(n):' '}).replace(/\s+/g,' ').trim();
const abs=(link,base)=>{try{const u=new URL(link,base);return C.isHttps(u.href)?u.href:null}catch{return null}};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dateIso=s=>{if(typeof s!=='string')return null;const x=s.match(/^(\d{4}-\d\d-\d\d)/);if(x)return x[1];const a=s.match(/\b(\d\d)\/(\d\d)\/(\d{4})\b/);return a?a[3]+'-'+a[2]+'-'+a[1]:null};
const anchors=(html,base)=>[...String(html).matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m=>({url:abs(m[1].replace(/&amp;/g,'&'),base),text:strip(m[2])})).filter(x=>x.url&&x.text);
const relevant=s=>/concurso publico|processo seletivo|selecao publica|edital de abertura|retifica(?:cao|r)/.test(norm(s));
function publication(source,id,title,url,extra={}){if(!C.isHttps(url)||!title)return null;return {id:source+':'+id,kind:'publication',source,title,url,city:'Localidade a confirmar',uf:config.uf,requirements:{complete:false},...extra}}
function cityFrom(s){return C.cities.find(c=>norm(s).includes(norm(c.name)))||null}
function withCity(o,text){const c=cityFrom(text);return c?{...o,city:c.name,cityId:c.id}:o}
async function get(url,headers={},format='json'){
 if(!C.isHttps(url))throw Error('URL insegura');
 const r=await fetch(url,{headers:{Accept:format==='json'?'application/json':'text/html, text/plain','User-Agent':'TetaGov/0.1 (coleta moderada; uso pessoal)',...headers},signal:AbortSignal.timeout(25000),redirect:Object.keys(headers).length?'error':'follow'});
 if(!r.ok)throw Error('HTTP '+r.status);if(!C.isHttps(r.url))throw Error('Redirecionamento inseguro');
 const len=Number(r.headers.get('content-length'));if(len>10*1024*1024)throw Error('Resposta acima do limite');
 const chunks=[];let total=0;for await(const c of r.body){total+=c.length;if(total>10*1024*1024)throw Error('Resposta acima do limite');chunks.push(Buffer.from(c))}
 const body=Buffer.concat(chunks).toString('utf8');return format==='json'?JSON.parse(body):body;
}
async function qd(date){let items=[],warnings=[];for(const term of ['"concurso público"','"processo seletivo simplificado"']){try{for(let page=0;page<4;page++){const q=new URLSearchParams({querystring:term,since:date,until:date,size:'50',offset:String(page*50),excerpt_size:'500',number_of_excerpts:'2'});config.municipalIds.forEach(x=>q.append('territory_ids',x));const res=await get('https://api.queridodiario.ok.org.br/gazettes?'+q);if(!Array.isArray(res.gazettes))throw Error('Formato inválido');items.push(...res.gazettes.map(C.safePublication).filter(o=>o&&o.date===date));if(res.gazettes.length<50||res.total_gazettes<=50*(page+1))break;if(page===3)warnings.push('Limite QD atingido')}}catch(e){warnings.push(e.message)}}return {items,warnings}}
function edbMap(row){const url=row.url||row.links?.edital_oficial;const title=row.nome||row.titulo;if(!title||!C.isHttps(url))return null;
 const o=publication('Editais do Brasil',String(row.id||digest(url)),String(title),url,{organization:row.orgao,organizer:row.banca,uf:row.uf||'BR',date:dateIso(row.publicado_em||row.data_publicacao),officialUrl:C.isHttps(row.links?.edital_oficial)?row.links.edital_oficial:null,deadline:dateIso(row.inscricoes?.fim),salaryText:C.value(row.remuneracao_maxima)!=null?'Até '+C.money(row.remuneracao_maxima):undefined,excerpt:[row.status,Array.isArray(row.cargos)?'Cargos: '+row.cargos.join(', '):null,Array.isArray(row.escolaridades)?'Escolaridades: '+row.escolaridades.join(', '):null,row.vagas!=null?'Vagas no edital: '+row.vagas:null].filter(Boolean).join(' · ')});
 return withCity(o,[row.orgao,title].join(' '));}
function qapiMap(row){const url=row.website||row.inscricoes||row.orgao?.website;const name=row.orgao?.nome||'Concurso público';if(!C.isHttps(url))return null;return withCity(publication('QAPI',String(row._id||digest(url)),String(name),url,{organization:name,organizer:row.banca?.nome,uf:row.siglaEstado||'BR',salaryText:row.remuneracao,deadlineText:row.fimInscricao,feeText:row.taxaInscricao,examText:row.dataProva,excerpt:[row.status,Array.isArray(row.cargos)?'Cargos: '+row.cargos.join(', '):null,row.requisitos,row.descricao].filter(Boolean).join(' · ')}),name)}
async function edb(){
 const key=process.env.EDB_KEY;let rows=[],warnings=[];
 if(key&&process.env.ENABLE_PAID==='1'){let page=1;const limit=Math.min(20,Math.max(1,Number(config.maxPaidPages)||1));for(let i=0;i<limit;i++){const r=await get('https://editaisdobrasil.com/api/v1/concursos?'+new URLSearchParams({uf:config.uf,limite:'50',pagina:String(page)}),{Authorization:'Bearer '+key});if(!Array.isArray(r.itens))throw Error('Formato inválido');rows.push(...r.itens);if(!r.proxima_pagina)break;page=r.proxima_pagina;if(i===limit-1)warnings.push('Paginação limitada por orçamento')}}
 else{const r=await get('https://editaisdobrasil.com/concursos.json');rows=Array.isArray(r)?r:(r.itens||r.concursos||r.data);if(!Array.isArray(rows))throw Error('Formato do catálogo aberto não reconhecido');rows=rows.filter(x=>!x.uf||x.uf===config.uf||x.uf==='BR'||x.uf==='Nacional');}
 const items=rows.map(edbMap).filter(Boolean);if(rows.length&&!items.length)warnings.push('Nenhum item possuía link e título reconhecidos');return {items,warnings}
}
async function qapi(){
 const key=process.env.QAPI_KEY;if(!key||process.env.ENABLE_PAID!=='1')return {items:[],status:'disabled',note:'Chave QAPI e ENABLE_PAID=1 necessários'};
 let rows=[],warnings=[];const max=Math.min(20,Math.max(1,Number(config.maxPaidPages)||1));for(let page=1;page<=max;page++){const r=await get('https://qapi.otunac.com/api/concursos?'+new URLSearchParams({siglaEstado:config.uf,page:String(page),size:'10'}),{'Q-Api-Key':key});if(!Array.isArray(r.concursos))throw Error('Formato inválido');rows.push(...r.concursos);if(page>=Number(r.pages)||r.concursos.length<10)break;if(page===max)warnings.push('Paginação limitada por orçamento')}return {items:rows.map(qapiMap).filter(Boolean),warnings}}
function pciParse(html){const url='https://www.pciconcursos.com.br/noticias/sul/';return C.unique(anchors(html,url).filter(x=>new URL(x.url).hostname==='www.pciconcursos.com.br'&&new URL(x.url).pathname.startsWith('/noticias/')&&(/(?:\bPR\b|Paran[aá])/i.test(x.text))&&relevant(x.text)).map(x=>withCity(publication('PCI Concursos',digest(x.url),x.text,x.url,{dateBasis:'observed'}),x.text)).filter(Boolean))}
async function allowed(url){
 const u=new URL(url);try{const txt=await get(u.origin+'/robots.txt',{},'text');let active=false;for(const line of txt.split(/\r?\n/)){const m=line.replace(/#.*/,'').match(/^\s*(User-agent|Disallow|Allow):\s*(.*?)\s*$/i);if(!m)continue;if(m[1].toLowerCase()==='user-agent'){active=m[2]==='*'||/tetagov/i.test(m[2]);continue}if(active&&m[1].toLowerCase()==='disallow'&&m[2]){const rx=m[2].split('*').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*');if(new RegExp('^'+rx).test(u.pathname+u.search))return false}}return true}catch(e){return /HTTP 404/.test(e.message)}}
async function pci(){const url='https://www.pciconcursos.com.br/noticias/sul/';if(!(await allowed(url)))return {items:[],status:'manual',note:'Robots ou acesso não confirmado; consulte no navegador'};const html=await get(url,{},'text');const items=pciParse(html);return {items,warnings:items.length?[]:['Não foi possível reconhecer notícias do PR na listagem']}}
function ampParse(html,date,base){
 let out=[];const sections=html.split(/(?=<h2\b)/i);for(const s of sections){const h=s.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);if(!h)continue;const title=strip(h[1]);if(!relevant(title))continue;const link=anchors(s,base).find(x=>/abrir mat[eé]ria/i.test(x.text)||/\/materia\//i.test(x.url));if(!link)continue;const t=strip(s);const m=t.match(/Circulaç[aã]o\s*(\d\d\/\d\d\/\d{4})/i);if(m&&dateIso(m[1])!==date)continue;out.push(withCity(publication('Diário Municipal AMP',digest(link.url),title,link.url,{date:m?date:null,dateBasis:m?'publication':'observed',excerpt:t.slice(0,1200)}),t));}return C.unique(out.filter(Boolean));
}
async function amp(date){
 const base='https://www.diariomunicipal.com.br/amp/pesquisar',items=[],warnings=[];if(!(await allowed(base)))return {items:[],status:'manual',note:'Acesso automatizado não confirmado'};
 for(const term of ['concurso público','processo seletivo']){try{const q=new URLSearchParams({'busca_avancada[dataInicio]':date,'busca_avancada[dataFim]':date,'busca_avancada[texto]':term,'busca_avancada[ordenacao]':'recente','busca_avancada[pagina]':'1'});const url=base+'?'+q;const page=await get(url,{},'text');const parsed=ampParse(page,date,base);items.push(...parsed);if(!parsed.length&&!/nenhuma mat[eé]ria|0 mat[eé]rias|nenhum resultado/i.test(strip(page)))warnings.push('Estrutura AMP não reconhecida ou sem resultados confirmados');}catch(e){warnings.push(e.message)}}return {items:C.unique(items),warnings};
}
function dioeParse(html,date,url){let rows=[];for(const m of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){const t=strip(m[1]);if(!/suplemento de concursos/i.test(norm(t))||dateIso(t.match(/\d\d\/\d\d\/\d{4}/)?.[0])!==date)continue;const a=anchors(m[1],url).find(x=>/pdf|edi[cç][aã]o|consulta/i.test(x.text+' '+x.url));rows.push(publication('DIOE Paraná',digest(t), 'Suplemento de Concursos Públicos – conferir edição',a?.url||url,{date,city:'Paraná',excerpt:t}));}return rows.filter(Boolean)}
async function dioe(date){const url='https://www.documentos.dioe.pr.gov.br/dioe/localizar.do';if(!(await allowed(url)))return {items:[],status:'manual',note:'Consulta manual ao DIOE'};const items=dioeParse(await get(url,{},'text'),date,url);return {items,warnings:items.length?[]:['Sem suplemento na página inicial; use pesquisa oficial para edições adicionais']}}
async function dados(){
 const key=process.env.DADOS_GOV_KEY;const q=new URLSearchParams({isPrivado:'false',pagina:'1',nomeConjuntoDados:'concurso público'});const r=await get('https://dados.gov.br/dados/api/publico/conjuntos-dados?'+q,key?{'chave-api-dados-abertos':key}:{});
 const rows=Array.isArray(r)?r:r.content||r.resultado||r.data||r.conjuntosDados;if(!Array.isArray(rows))return {items:[],status:'partial',note:'Catálogo respondeu, formato a conferir'};
 const catalog=rows.map(x=>({name:x.titulo||x.nome||x.nomeConjuntoDados||x.title,id:x.id,url:x.url})).filter(x=>x.name);return {items:[],status:'catalog',catalog,note:'Catálogo de bases, não feed de editais; resultados não misturados aos concursos'};
}
async function portal(entry){if(entry.mode!=='html')return {items:[],status:'manual',note:'URL pública para consulta: '+entry.url};if(!(await allowed(entry.url)))return {items:[],status:'manual',note:'Acesso automatizado não confirmado'};const h=await get(entry.url,{},'text');return {items:anchors(h,entry.url).filter(x=>relevant(x.text)).map(x=>withCity(publication(entry.name,digest(x.url),x.text,x.url,{city:entry.city||'Localidade a confirmar'}),entry.city||x.text)).filter(Boolean)}}
function load(file,fallback){try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch{return fallback}}
function atomic(file,data){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2));fs.renameSync(file+'.tmp',file)}
async function main(){
 const date=process.argv[2]||new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Use YYYY-MM-DD');
 const stateFile=path.join(root,'state.json'),state=load(stateFile,{}),outFile=path.join(root,'data',date+'.json'),old=load(outFile,{items:[]});
 const tasks=[['Querido Diário',config.queridoDiario,()=>qd(date)],['Editais do Brasil',config.editaisDoBrasil&&!publicMode,edb],['QAPI',config.qapi&&!publicMode,qapi],['PCI Concursos',config.pci,pci],['Diário Municipal AMP',true,()=>amp(date)],['DIOE Paraná',true,()=>dioe(date)],['Dados.gov.br',config.dadosGov,dados],...(config.portals||[]).filter(e=>!['Diário Municipal AMP','DIOE Paraná'].includes(e.name)).map(e=>[e.name,true,()=>portal(e)])];
 const sources=[],items=[];for(const [name,on,fn] of tasks){if(!on){sources.push({name,status:'disabled'});continue}try{const r=await fn();const count=r.items.length;for(const raw of r.items){const previous=state[raw.id];const hash=digest(JSON.stringify(raw));let o={...raw};if(!o.date){if(previous&&previous.hash===hash){if(previous.date!==date)continue;o.date=date}else{o.date=date;o.dateBasis='observed';if(previous){o.revision=true;o.previousDate=previous.date}}}if(o.date===date)items.push(o);state[raw.id]={hash,date:o.date};}sources.push({name,status:r.status||(r.warnings?.length?'partial':'ok'),count,note:r.note||r.warnings?.join('; '),catalog:r.catalog});}catch(e){sources.push({name,status:'error',note:String(e.message).slice(0,300)})}}
 // Keep the original publication and stable identifiers; refresh its facts independently of the discovery hash.
 const combined=new Map((old.items||[]).map(o=>[o.id,o]));
 for(const raw of items){const previous=combined.get(raw.id);combined.set(raw.id,{...previous,...raw,evidence:previous?.evidence});}
 const eligible=[...combined.values()].filter(o=>o.kind==='publication'&&!['Querido Diário','DIOE Paraná'].includes(o.source));
 // Previously unsuccessful/unprocessed records are retried, with PCI prioritized and a bounded runtime.
 const priority=o=>o.source==='PCI Concursos'?0:1;
 eligible.sort((a,b)=>priority(a)-priority(b)||(a.enrichment==='ok')-(b.enrichment==='ok')||String(a.id).localeCompare(String(b.id)));
 const limit=Math.min(60,Math.max(1,Number(process.env.TETAGOV_ENRICH_LIMIT)||45)), until=Date.now()+240000;
 const candidates=eligible.slice(0,limit);let checked=0,successful=0,partial=0,cargoCount=0,next=0;
 async function worker(){while(next<candidates.length&&Date.now()<until){const o=C.resolveCity(candidates[next++],C.settings());try{
  const result=await E.enrich(o);checked++;if(result.status==='ok')successful++;else partial++;
  combined.set(o.id,result.parent);
  for(const c of result.cargos){const prior=combined.get(c.id);if(prior&&result.status==='partial'&&Object.values(prior.evidence||{}).some(e=>e.method==='pdf')&&!Object.values(c.evidence||{}).some(e=>e.method==='pdf'))continue;combined.set(c.id,c);cargoCount++}
 }catch{checked++;partial++}await new Promise(r=>setTimeout(r,200));}}
 await Promise.all([worker(),worker()]);
 sources.push({name:'Enriquecimento',status:partial||checked<eligible.length?'partial':'ok',count:cargoCount,note:checked+' publicações consultadas; '+successful+' com cargos identificados; '+partial+' parciais; '+Math.max(0,eligible.length-checked)+' pendentes'});
 const unique=[...combined.values()];atomic(outFile,{schemaVersion:1,date,generatedAt:new Date().toISOString(),sources,items:unique});atomic(stateFile,state);console.log(JSON.stringify({date,items:unique.length,sources},null,2));
}
module.exports={edbMap,qapiMap,pciParse,ampParse,dioeParse,anchors,publication};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});

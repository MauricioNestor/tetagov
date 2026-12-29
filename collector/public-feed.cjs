'use strict';
// Publish structured facts and evidence locators, never full articles or PDF text.
const fs=require('node:fs'),path=require('node:path');
const permitted=new Set(['Querido Diário','PCI Concursos','Diário Municipal AMP','DIOE Paraná']);
const fields=['id','parentId','kind','title','city','cityId','uf','date','dateBasis','source','url','officialUrl','organization','organizer','number','salary','salaryText','hours','vacancies','vacancyText','fee','feeText','registrationStart','deadline','exam','contract','page','requirements','enrichment','cargoCode'];
function https(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
function sanitize(o){
 const item={};for(const k of fields)if(o[k]!=null)item[k]=o[k];
 item.kind=o.kind==='cargo'?'cargo':'publication';
 if(item.kind==='publication'&&o.source==='Diário Municipal AMP')item.title='Publicação de concurso ou seleção — consultar matéria';
 const r=o.requirements||{};item.requirements={complete:false};
 for(const k of ['education','cnh','other'])if(typeof r[k]==='string')item.requirements[k]=r[k];
 for(const k of ['credentials','degrees','technical','experience'])if(Array.isArray(r[k]))item.requirements[k]=r[k].filter(v=>typeof v==='string');
 if(!https(item.officialUrl))delete item.officialUrl;
 if(o.evidence&&typeof o.evidence==='object'){item.evidence={};for(const [key,e] of Object.entries(o.evidence))if(fields.includes(key)&&key in item&&e&&https(e.url)&&['title','html','pdf'].includes(e.method))item.evidence[key]={url:e.url,method:e.method,...(Number.isInteger(e.page)&&e.page>0?{page:e.page}:{})};}
 return item;
}
function publicFeed(data){
 const items=(data.items||[]).filter(o=>permitted.has(o.source)&&https(o.url)).map(sanitize);
 const sources=(data.sources||[]).map(s=>({name:s.name,status:s.status,count:s.count,note:s.name==='Editais do Brasil'?'Catálogo consultado diretamente no aplicativo; não republicado.':s.name==='QAPI'?'API opcional para coleta local; não republicada.':s.name==='Enriquecimento'?s.note:undefined}));
 return {schemaVersion:1,date:data.date,generatedAt:data.generatedAt,sources,items};
}
module.exports={publicFeed};
if(require.main===module){const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Uso: node collector/public-feed.cjs origem destino');const data=JSON.parse(fs.readFileSync(input,'utf8'));fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(publicFeed(data),null,2))}

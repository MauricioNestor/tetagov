/* TetaGov — pure domain functions, shared by Android and browser. */
(function(root,factory){const core=factory();if(typeof module==='object'&&module.exports)module.exports=core;else root.Core=core;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const criteria=[['salary','Remuneração efetiva'],['distance','Localização'],['stability','Estabilidade'],['hours','Jornada'],['career','Progressão de carreira']];
const cities=[
 {id:'4124020',name:'Santa Tereza do Oeste',distance:0,enabled:true},
 {id:'4104808',name:'Cascavel',distance:null,enabled:true},
 {id:'4105300',name:'Céu Azul',distance:null,enabled:true},
 {id:'4113452',name:'Lindoeste',distance:null,enabled:true},
 {id:'4115804',name:'Medianeira',distance:null,enabled:true},
 {id:'4108304',name:'Foz do Iguaçu',distance:null,enabled:true}
];
const defaults={home:'Oeste do Paraná', radius:100, costKm:0.50, speed:65, daysMonth:22, daysWeek:5, education:'', technical:'', degrees:'', licenses:[], credentials:'', experience:'', weights:{salary:30,distance:20,stability:25,hours:15,career:10}, targetSalary:3500,targetHours:30,contracts:['stat','clt','temp'],cities,mode:'demo',feedUrl:'https://raw.githubusercontent.com/MauricioNestor/tetagov/feed/data/{date}.json',sourceQD:true,sourceEDB:true,notificationsEnabled:true,notificationHours:1};
const levels={fundamental:1,medio:2,superior:3,pos:4};
const levelLabels={fundamental:'Fundamental completo',medio:'Ensino médio completo',tecnico:'Curso técnico',superior:'Superior completo',pos:'Pós-graduação'};
const contractLabels={stat:'Estatutário',clt:'Emprego público CLT',temp:'Temporário'};
const groups=['compatível','indeterminado','incompatível'];
const clamp=x=>Math.max(0,Math.min(1,x));
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const list=x=>String(x??'').split(/[;\n,]/).map(norm).filter(Boolean);
const value=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const clone=x=>JSON.parse(JSON.stringify(x));
const money=x=>x==null?'Não informado':x.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const localDate=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const shift=(iso,delta)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+delta);return localDate(d);};
const fmtDate=s=>s&&/^\d{4}-\d{2}-\d{2}$/.test(s)?new Date(s+'T12:00:00').toLocaleDateString('pt-BR'):'Não informado';
const isHttps=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
function settings(raw={}){
 return {...clone(defaults),...raw,weights:{...defaults.weights,...raw.weights},cities:Array.isArray(raw.cities)?raw.cities:clone(cities),licenses:Array.isArray(raw.licenses)?raw.licenses:clone(defaults.licenses),contracts:Array.isArray(raw.contracts)?raw.contracts:clone(defaults.contracts)};
}
function eligible(o,p){
 const r=o.requirements||{};const fail=[],unknown=[];
 if(o.kind==='publication'||!r.complete) unknown.push('Requisitos ainda não verificados integralmente');
 if(r.education){
  if(r.education==='tecnico'){if(!list(p.technical).length)unknown.push('Curso técnico não declarado');}
  else if(levels[r.education]){if(!levels[p.education])unknown.push('Escolaridade não confirmada');else if(levels[p.education]<levels[r.education])fail.push('Escolaridade insuficiente');}
  else unknown.push('Escolaridade requer conferência');
 }else unknown.push('Escolaridade não informada');
 for(const [field,profile,label] of [['degrees','degrees','Formação'],['technical','technical','Curso técnico'],['credentials','credentials','Registro/habilitação'],['experience','experience','Experiência']]){
  const req=Array.isArray(r[field])?r[field].map(norm).filter(Boolean):[];
  if(!req.length)continue;
  const have=list(p[profile]);
  if(!have.length)unknown.push(label+' não declarada: '+req.join(' / '));
  else if(!req.every(x=>have.includes(x)))unknown.push(label+' específica a conferir: '+req.join(' / '));
 }
 // Explicit matching rule for specific degrees; known nonmatching qualification is not enough to rule out equivalence.
 if(r.exclusiveDegree===true&&Array.isArray(r.degrees)&&r.degrees.length&&list(p.degrees).length&&!r.degrees.some(x=>list(p.degrees).includes(norm(x))))fail.push('Graduação específica não corresponde ao perfil');
 if(r.cnh){
  const req=String(r.cnh).toUpperCase();const have=p.licenses||[];const order=['B','C','D','E'];let valid=false;
  if(req==='A')valid=have.includes('A');
  else if(order.includes(req))valid=have.some(x=>order.indexOf(x)>=order.indexOf(req));
  else unknown.push('Categoria de CNH a conferir');
  if((req==='A'||order.includes(req))&&!valid){if(have.length)fail.push('CNH '+req+' exigida');else unknown.push('CNH não declarada');}
 }
 if(r.other)unknown.push('Outros requisitos precisam de conferência');
 return {group:fail.length?2:unknown.length?1:0,reasons:[...fail,...unknown]};
}
function resolveCity(o,p){
 // Infer a city only from explicitly named municipal entities, not arbitrary title words.
 const known=p.cities.find(c=>o.cityId&&c.id===o.cityId)||p.cities.find(c=>norm(c.name)===norm(o.city));
 if(known)return {...o,city:known.name,cityId:known.id};
 const missing=!o.city||/^(localidade a confirmar|município não informado|paraná)$/i.test(o.city);
 if(!missing)return o;
 const candidates=[o.organization,o.title].filter(x=>typeof x==='string');
 for(const raw of candidates){
  let m=raw.match(/(?:Prefeitura(?: Municipal)?|Câmara(?: Municipal)?|Município) de\s+(.+?)\s*[-–—]\s*(?:PR|Paraná)\b/i);
  if(!m&&raw===o.organization)m=raw.match(/^(?:Prefeitura(?: Municipal)?|Câmara(?: Municipal)?|Município) de\s+([^,;()]+)$/i);
  if(!m)continue;
  const name=m[1].trim();if(!name||name.length>70||/\b(concurso|processo seletivo|edital)\b/i.test(name))continue;
  const c=p.cities.find(x=>norm(x.name)===norm(name));
  return {...o,city:c?.name||name,cityId:c?.id||o.cityId,cityInferred:true};
 }
 return o;
}
function distanceOf(o,p){
 const c=p.cities.find(c=>c.id===o.cityId)||p.cities.find(c=>norm(c.name)===norm(o.city));const d=value(c?.distance);
 return d??value(o.distance);
}
function metrics(o,p){
 const salary=value(o.salary),benefits=value(o.benefits),deductions=value(o.deductions),hours=value(o.hours),distance=distanceOf(o,p);
 const days=value(o.daysWeek)||value(p.daysWeek)||5, month=value(p.daysMonth)||22, cost=value(p.costKm)??0, speed=value(p.speed)||65;
 const transport=distance==null?null:distance*2*month*cost;
 const grossTotal=salary==null?null:salary+(benefits??0);
 // Label estimate as gross if deductions absent; never label it net.
 const effective=grossTotal==null||transport==null?null:grossTotal-(deductions??0)-transport;
 const workHours=hours>0?hours/days*month:null;
 const travelHours=distance==null?null:distance*2*month/speed;
 return {salary,benefits,deductions,hours,distance,transport,effective,estimatedWithoutDeductions:deductions==null,benefitsUnknown:benefits==null,
  hourly:workHours&&grossTotal!=null?grossTotal/workHours:null,
  effectiveHourly:effective!=null&&workHours&&travelHours!=null?effective/(workHours+travelHours):null,travelHours};
}
function ranking(o,p){
 const m=metrics(o,p),s={
 salary:m.effective!=null?clamp(m.effective/(value(p.targetSalary)||3500)):null,
 distance:m.distance!=null?1/(1+m.distance/(value(p.radius)||100)):null,
 stability:o.contract&&contractLabels[o.contract]?(p.contracts.includes(o.contract)?({stat:1,clt:.76,temp:.30}[o.contract]):0):null,
 hours:m.hours>0?clamp((value(p.targetHours)||30)/m.hours):null,
 career:value(o.careerScore)!=null?clamp(o.careerScore/100):null
 };
 let weight=0,weighted=0,known=0;
 for(const [key] of criteria){const w=value(p.weights[key])??0;weight+=w;if(s[key]!=null){known+=w;weighted+=w*s[key];}}
 return {score:known?Math.round(100*weighted/known):null,coverage:weight?Math.round(100*known/weight):0,parts:s,compat:eligible(o,p),m};
}
function order(items,p){return items.map(o=>resolveCity(o,p)).map(o=>({...o,rank:ranking(o,p)})).sort((a,b)=>a.rank.compat.group-b.rank.compat.group||(b.rank.score??-1)-(a.rank.score??-1)||b.rank.coverage-a.rank.coverage||String(a.title).localeCompare(String(b.title),'pt-BR')||String(a.id).localeCompare(String(b.id)));}
function safePublication(g){
 const text=(Array.isArray(g.excerpts)?g.excerpts:[]).map(e=>typeof e==='string'?e:'').join('\n\n').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
 const url=isHttps(g.url)?g.url:null; if(!url||!g.date)return null;
 const date=String(g.date).slice(0,10);
 const title=/retifica(?:ção|cao|r)/i.test(text)?'Possível retificação de concurso':'Publicação para conferência';
 return {id:'qd:'+url+'|'+date,kind:'publication',title,city:String(g.territory_name||'Município não informado'),cityId:String(g.territory_id||''),uf:String(g.state_code||''),date,url,source:'Querido Diário',excerpt:text,requirements:{complete:false},salary:null,benefits:null,hours:null,contract:null};
}
function normalizeRequirements(r){
 if(!r||typeof r!=='object')return {complete:false};
 const out={complete:r.complete===true,exclusiveDegree:r.exclusiveDegree===true};
 for(const k of ['education','cnh','other'])if(typeof r[k]==='string')out[k]=r[k];
 for(const k of ['degrees','technical','credentials','experience'])if(Array.isArray(r[k]))out[k]=r[k].filter(x=>typeof x==='string');
 return out;
}
function validateFeed(data,date){
 if(!data||data.schemaVersion!==1||!Array.isArray(data.items))throw new Error('Feed inválido: esperado schemaVersion 1 e items.');
 return data.items.filter(o=>o&&typeof o.id==='string'&&typeof o.title==='string'&&typeof o.city==='string'&&o.date===date&&isHttps(o.url)&&(!o.kind||['cargo','publication'].includes(o.kind))).map(o=>({...o,kind:o.kind||'cargo',source:String(o.source||'Feed JSON'),requirements:normalizeRequirements(o.requirements)}));
}
function unique(items){return [...new Map(items.map(o=>[o.id,o])).values()];}
function demo(date,today=localDate()){
 if(date!==today&&date!==shift(today,-1)&&date!==shift(today,-2))return [];
 const base={date,uf:'PR',kind:'cargo',demo:true,source:'Demonstração',number:'EXEMPLO',requirements:{complete:true},deadline:shift(date,18),exam:shift(date,42)};
 const make=(id,title,city,cityId,distance,details)=>({...base,id:'demo-'+date+'-'+id,title,city,cityId,distance,...details});
 if(date!==today)return [make('historic','Auxiliar de serviços gerais','Lindoeste','4113452',18,{salary:2200,benefits:400,deductions:null,hours:40,contract:'stat',requirements:{complete:true,education:'fundamental'},vacancies:3})];
 return [
 make('merenda','Merendeiro','Santa Tereza do Oeste','4124020',3,{salary:2850,benefits:600,deductions:280,hours:30,contract:'stat',career:'Progressão horizontal de 3% a cada 2 anos (exemplo)',careerScore:85,vacancies:4,fee:50,requirements:{complete:true,education:'fundamental'},duties:'Preparo e distribuição de refeições escolares; higienização da cozinha.'}),
 make('adm','Auxiliar administrativo','Cascavel','4104808',24,{salary:3280,benefits:500,deductions:350,hours:40,contract:'stat',vacancies:8,fee:80,requirements:{complete:true,education:'medio'},duties:'Atendimento e rotinas administrativas.'}),
 make('motor','Motorista','Céu Azul','4105300',22,{salary:3650,benefits:400,deductions:380,hours:40,contract:'clt',vacancies:2,fee:65,requirements:{complete:true,education:'fundamental',cnh:'D'}}),
 make('analista','Analista de sistemas','Medianeira','4115804',55,{salary:5100,benefits:600,deductions:650,hours:40,contract:'stat',careerScore:75,career:'Plano de carreira informado (exemplo)',vacancies:1,requirements:{complete:true,education:'superior'}}),
 make('oper','Operador de máquinas','Cascavel','4104808',24,{salary:3900,hours:40,contract:'stat',requirements:{complete:false,education:'medio',other:'Certificado específico a confirmar'}}),
 make('enfer','Enfermeiro','Santa Tereza do Oeste','4124020',3,{salary:6800,benefits:700,hours:30,contract:'stat',requirements:{complete:true,education:'superior',degrees:['Enfermagem'],exclusiveDegree:true,credentials:['COREN']}}),
 make('carreta','Motorista carreteiro','Foz do Iguaçu','4108304',95,{salary:7200,benefits:650,hours:40,contract:'clt',requirements:{complete:true,education:'medio',cnh:'E'}})
 ];
}
return {criteria,cities,defaults,settings,levels,levelLabels,contractLabels,groups,value,money,localDate,shift,fmtDate,isHttps,eligible,metrics,ranking,order,resolveCity,safePublication,validateFeed,unique,demo};
});

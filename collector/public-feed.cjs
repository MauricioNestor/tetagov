'use strict';
// The public branch carries links and minimal metadata only, not the provider catalog or diary excerpts.
const fs=require('node:fs'),path=require('node:path');
const input=process.argv[2],output=process.argv[3];if(!input||!output)throw Error('Uso: node collector/public-feed.cjs origem destino');
const data=JSON.parse(fs.readFileSync(input,'utf8'));
const permitted=new Set(['Querido Diário','PCI Concursos','Diário Municipal AMP','DIOE Paraná']);
const items=(data.items||[]).filter(o=>permitted.has(o.source)).map(o=>({
  id:o.id,kind:'publication',title:o.source==='Diário Municipal AMP'?'Publicação de concurso ou seleção — consultar matéria':o.title,
  city:o.city,cityId:o.cityId,uf:o.uf,date:o.date,dateBasis:o.dateBasis,source:o.source,url:o.url,requirements:{complete:false}
}));
const sources=(data.sources||[]).map(s=>({name:s.name,status:s.status,count:s.count,note:s.name==='Editais do Brasil'?'Catálogo consultado diretamente no aplicativo; não republicado.':s.name==='QAPI'?'API opcional para coleta local; não republicada.':undefined}));
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify({schemaVersion:1,date:data.date,generatedAt:data.generatedAt,sources,items},null,2));

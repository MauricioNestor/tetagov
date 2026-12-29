'use strict';
// The web build uses the same core/UI; does not change the Android artifacts.
const fs=require('node:fs'),path=require('node:path'),base=__dirname,output=path.join(base,'../dist/pages');
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
let html=read('template.html').replace('<body>','<body class="web-app">')
 .replace('<main id="main"','<div id="desktopSearchWrap" class="desktop-search"><label for="desktopSearch">Buscar concursos</label><input id="desktopSearch" type="search" placeholder="Cargo, município ou palavra-chave" autocomplete="off"></div><main id="main"')
 .replace('<script>/*CORE*/</script>','<script>window.TetaGovWeb=true;</script><script>/*CORE*/</script>');
for(const [marker,content] of [['/*STYLE*/',read('style.css')+'\n'+read('desktop.css')],['/*CORE*/',read('core.js')],['/*UI*/',read('ui.js')]])html=html.replace(marker,()=>content);
fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'index.html'),html);fs.writeFileSync(path.join(output,'.nojekyll'),'');
fs.copyFileSync(path.join(base,'../docs/municipios-brasileiros-LICENSE.txt'),path.join(output,'municipios-brasileiros-LICENSE.txt'));
console.log('Site: dist/pages/index.html');

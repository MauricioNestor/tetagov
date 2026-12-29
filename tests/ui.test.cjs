const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../web/core.js');
test('UI renderiza feed, detalhes, favoritos e configurações sem erro de execução',async()=>{
 const nodes={},handlers={},store={};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 const main=()=>nodes.main.innerHTML,click=(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}});
 assert.match(main(),/Merendeiro/);assert.match(main(),/Modo demonstração/);assert.match(main(),/Incompatíveis/);
 click('expand',{i:'0'});assert.match(main(),/Composição da relevância/);
 click('favorite',{i:'0'});click('nav',{view:'saved'});assert.match(main(),/Salvos/);assert.equal((main().match(/class="job"/g)||[]).length,1);
 click('nav',{view:'settings'});click('section',{section:'weights'});assert.match(main(),/Pesos de ordenação/);handlers.input({target:{dataset:{weight:'salary'},value:'95'}});assert.ok(JSON.parse(store['tetagov:settings']).weights.salary===95);
 click('settingsBack');click('section',{section:'sources'});assert.match(main(),/Editais do Brasil/);assert.match(main(),/QAPI/);
 const date=C.localDate();await handlers.change({target:{id:'importFeed',files:[{size:500,text:async()=>JSON.stringify({schemaVersion:1,date,items:[{id:'t',date,title:'Teste importado',city:'Cascavel',url:'https://example.com'}]})}]}});
 assert.match(main(),/Teste importado/);assert.doesNotMatch(main(),/Modo demonstração/);assert.match(main(),/JSON importado/);click('expand',{i:'0'});assert.match(main(),/A conferir/);
});

test('feed chega antes das outras fontes e TLS não despeja stack trace',async()=>{
 const nodes={},handlers={},store={'tetagov:settings':JSON.stringify({mode:'live',sourceQD:true,sourceEDB:false,feedUrl:'https://example.com/{date}.json'})};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 let rejectQD,qdCalls=0;
 const date=C.localDate(),payload={schemaVersion:1,date,items:[{id:'pr1',city:'Localidade a confirmar',title:'Câmara de Paranaguá - PR abre concurso público',date,url:'https://example.com/editais',kind:'publication'}],sources:[{name:'Dados.gov.br',status:'error'}]};
 const fetch=async url=>{if(url.startsWith('https://example.com/'))return {ok:true,json:async()=>payload};qdCalls++;return new Promise((res,rej)=>rejectQD=rej)};
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},fetch,setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 await new Promise(setImmediate);
 assert.match(nodes.main.innerHTML,/Paranaguá · PR|Paranaguá/);
 assert.match(nodes.main.innerHTML,/Consultando fontes/);
 rejectQD(new Error('Read error SSL routines:OPENSSL_internal:SSLV3_ALERT_HANDSHAKE_FAILURE '+('X'.repeat(500))));
 await new Promise(setImmediate);
 assert.match(nodes.main.innerHTML,/Consulta parcial · 1 registros/);
 assert.doesNotMatch(nodes.main.innerHTML,/OPENSSL|SSLV3|HANDSHAKE|XXXX/);
 assert.equal(qdCalls,1);
 handlers.click({target:{closest:()=>({dataset:{act:'sources'}})}});
 assert.match(nodes.main.innerHTML,/Falha na conexão segura \(TLS\)/);
 assert.doesNotMatch(nodes.main.innerHTML,/OPENSSL|SSLV3|HANDSHAKE|XXXX/);
});

test('preferências de notificação são persistidas e entregues à ponte Android',()=>{
 const nodes={},handlers={},calls=[],store={'tetagov:settings':JSON.stringify({mode:'live',sourceQD:false,sourceEDB:false,feedUrl:'',notificationsEnabled:true,notificationHours:1})};
 const bridge={configureNotifications:(...args)=>calls.push(args),notificationStatus:()=> 'Ativas · verificação aproximada a cada 1h'};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{AndroidBridge:bridge,scrollTo(){},open(){}},AndroidBridge:bridge,localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 const click=(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}});
 click('nav',{view:'settings'});click('section',{section:'notifications'});
 assert.match(nodes.main.innerHTML,/Avisar sobre novos registros/);assert.match(nodes.main.innerHTML,/Permissões do Android/);
 handlers.change({target:{dataset:{key:'notificationHours'},type:'select-one',value:'6'}});
 assert.deepEqual(calls.at(-1),[true,6,'',false]);
 handlers.change({target:{dataset:{check:'notificationsEnabled'},checked:false}});
 assert.deepEqual(calls.at(-1),[false,6,'',false]);
 assert.equal(JSON.parse(store['tetagov:settings']).notificationsEnabled,false);
});

test('exibição oculta ausentes mas não zero; configuração pode reexibir campos',async()=>{
 const nodes={},handlers={},store={'tetagov:settings':JSON.stringify({mode:'live',sourceQD:false,sourceEDB:false,feedUrl:''})};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 const click=(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}}),date=C.localDate();
 await handlers.change({target:{id:'importFeed',files:[{size:500,text:async()=>JSON.stringify({schemaVersion:1,date,items:[{id:'t',date,title:'Concurso teste',city:'Cascavel',url:'https://example.com',fee:0,vacancies:0,kind:'cargo'}]})}]}});
 click('expand',{i:'0'});assert.match(nodes.main.innerHTML,/Gratuita \(R\$ 0,00\)/);assert.match(nodes.main.innerHTML,/0 vaga\(s\)/);assert.doesNotMatch(nodes.main.innerHTML,/<dt>Benefícios<\/dt>|Salário não informado|<dt>Escolaridade<\/dt>/);
 click('nav',{view:'settings'});click('section',{section:'display'});assert.match(nodes.main.innerHTML,/Ocultar informações não extraídas/);handlers.change({target:{dataset:{check:'hideUnknown'},checked:false}});assert.equal(JSON.parse(store['tetagov:settings']).hideUnknown,false);
 click('nav',{view:'feed'});assert.match(nodes.main.innerHTML,/<dt>Benefícios<\/dt>|Salário não informado/);
});

test('filtro opcional de raio oculta apenas distâncias conhecidas fora do limite',async()=>{
 const nodes={},handlers={},store={'tetagov:settings':JSON.stringify({mode:'live',sourceQD:false,sourceEDB:false,feedUrl:'',radius:100})};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 const click=(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}}),date=C.localDate(),base={date,uf:'PR',url:'https://example.com',kind:'publication'};
 const items=[{...base,id:'far',city:'Paranaguá',title:'Longe'},{...base,id:'near',city:'Cascavel',title:'Perto'},{...base,id:'unknown',city:'Localidade a confirmar',title:'Local incerto'}];
 await handlers.change({target:{id:'importFeed',files:[{size:500,text:async()=>JSON.stringify({schemaVersion:1,date,items})}]}});
 assert.ok(nodes.main.innerHTML.indexOf('Perto')<nodes.main.innerHTML.indexOf('Longe'));assert.match(nodes.main.innerHTML,/em linha reta/);
 click('nav',{view:'settings'});click('section',{section:'location'});handlers.change({target:{dataset:{check:'hideOutsideRadius'},checked:true}});
 click('nav',{view:'feed'});assert.match(nodes.main.innerHTML,/Perto/);assert.match(nodes.main.innerHTML,/Local incerto/);assert.doesNotMatch(nodes.main.innerHTML,/>Longe</);assert.match(nodes.main.innerHTML,/1 fora do raio/);
});

test('filtro de inscrições é default, distingue ausentes, reexibe encerrados e preserva salvos',async()=>{
 const nodes={},handlers={},store={'tetagov:settings':JSON.stringify({mode:'live',sourceQD:false,sourceEDB:false,feedUrl:''})};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);
 const click=(act,extra={})=>handlers.click({target:{closest:()=>({dataset:{act,...extra}})}}),date=C.localDate(),base={date,city:'Cascavel',uf:'PR',url:'https://example.com',kind:'publication'};
 const list=[{...base,id:'z',title:'Z Expirado',deadline:C.shift(date,-60)},{...base,id:'a',title:'A Vigente',registrationStart:C.shift(date,-3),deadline:date},{...base,id:'b',title:'B Futuro',registrationStart:C.shift(date,3),deadline:C.shift(date,10)},{...base,id:'c',title:'C Incerto'}];
 await handlers.change({target:{id:'importFeed',files:[{size:500,text:async()=>JSON.stringify({schemaVersion:1,date,items:list})}]}});
 assert.doesNotMatch(nodes.main.innerHTML,/>Z Expirado</);assert.match(nodes.main.innerHTML,/>A Vigente</);assert.match(nodes.main.innerHTML,/>B Futuro</);assert.match(nodes.main.innerHTML,/>C Incerto</);assert.match(nodes.main.innerHTML,/1 com inscrições encerradas ocultos/);
 assert.match(nodes.main.innerHTML,/Inscrições futuras/);assert.match(nodes.main.innerHTML,/Prazo a confirmar/);
 const change=v=>handlers.change({target:{type:'select-one',dataset:{key:'registrationFilter'},value:v}});
 change('confirmed');assert.doesNotMatch(nodes.main.innerHTML,/>C Incerto</);
 change('all');assert.match(nodes.main.innerHTML,/>Z Expirado</);assert.match(nodes.main.innerHTML,/Inscrições encerradas/);
 const index=Array.from(nodes.main.innerHTML.matchAll(/<h3>(.*?)<\/h3>/g)).findIndex(m=>m[1]==='Z Expirado');assert.ok(index>=0);
 click('favorite',{i:String(index)});change('active');assert.doesNotMatch(nodes.main.innerHTML,/>Z Expirado</);
 click('nav',{view:'saved'});assert.match(nodes.main.innerHTML,/>Z Expirado</);
 assert.equal(JSON.parse(store['tetagov:settings']).registrationFilter,'active');
});

test('catálogo direto reconhece início e fim brasileiros e ignora status genérico em andamento',async()=>{
 const nodes={},handlers={},store={'tetagov:settings':JSON.stringify({mode:'live',sourceQD:false,sourceEDB:true,feedUrl:''})},date=C.localDate(),base={publicado_em:date,uf:'PR',url:'https://example.com/edital',status:'Em andamento'};
 const doc={getElementById:id=>nodes[id]??(nodes[id]={textContent:'',innerHTML:'',classList:{toggle(){},add(){},remove(){}}}),addEventListener:(event,cb)=>handlers[event]=cb};
 const br=s=>s.split('-').reverse().join('/');
 const payload=[{...base,id:'1',nome:'Cascavel expirado',inscricoes:{fim:br(C.shift(date,-60))}},{...base,id:'2',nome:'Cascavel futuro',inscricoes:{inicio:br(C.shift(date,2)),fim:br(C.shift(date,10))}}];
 const context={Core:C,document:doc,window:{scrollTo(){},open(){}},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},setTimeout:()=>0,clearTimeout(){},navigator:{},URLSearchParams,AbortSignal,console,fetch:async()=>({ok:true,json:async()=>payload})};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../web/ui.js'),'utf8'),context);await new Promise(setImmediate);
 assert.doesNotMatch(nodes.main.innerHTML,/Cascavel expirado/);assert.match(nodes.main.innerHTML,/Cascavel futuro/);assert.match(nodes.main.innerHTML,/Inscrições futuras/);
});

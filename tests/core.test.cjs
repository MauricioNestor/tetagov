const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../web/core.js'),A=require('../collector/collect.cjs');
const p=C.settings({education:'superior',degrees:'Ciência da Computação',licenses:['D']});
test('incompatíveis ao final, independentemente da nota',()=>{
 const base={id:'a',title:'Merendeiro',salary:2500,hours:40,distance:20,contract:'stat',requirements:{complete:true,education:'fundamental'}};
 const bad={...base,id:'b',title:'Motorista E',salary:30000,distance:0,hours:20,requirements:{complete:true,education:'medio',cnh:'E'}};
 const unsure={...base,id:'c',requirements:{complete:false,education:'medio'}};
 assert.deepEqual(C.order([bad,unsure,base],p).map(x=>x.id),['a','c','b']);assert.equal(C.eligible(bad,p).group,2)
});
test('CNH D satisfaz B, C e D, não A ou E',()=>{for(const k of ['B','C','D'])assert.equal(C.eligible({requirements:{complete:true,education:'medio',cnh:k}},p).group,0);for(const k of ['A','E'])assert.equal(C.eligible({requirements:{complete:true,education:'medio',cnh:k}},p).group,2)});
test('requisitos faltantes não viram incompatibilidade',()=>assert.equal(C.eligible({requirements:{complete:false,education:'superior',degrees:['Direito']}},C.settings()).group,1));
test('educação superior não presume curso técnico',()=>assert.equal(C.eligible({requirements:{complete:true,education:'tecnico'}},p).group,1));
test('cálculo efetivo não confunde bruto com líquido',()=>{const m=C.metrics({salary:3000,benefits:600,deductions:300,hours:30,distance:5},p);assert.equal(m.transport,110);assert.equal(m.effective,3190);assert.equal(m.estimatedWithoutDeductions,false);assert.equal(C.metrics({salary:3000,hours:30,distance:5},p).estimatedWithoutDeductions,true)});
test('campos desconhecidos não viram zero e cobertura é separada',()=>{const r=C.ranking({kind:'publication',requirements:{complete:false}},p);assert.equal(r.score,null);assert.equal(r.coverage,0);assert.equal(r.m.effective,null)});
test('pesos zero não causam NaN',()=>assert.equal(C.ranking({hours:30},C.settings({weights:{salary:0,distance:0,stability:0,hours:0,career:0}})).score,null));
test('fontes externas preservam links e não inventam vencimento por cargo',()=>{const e=A.edbMap({id:'ed1',nome:'Concurso Cascavel',orgao:'Prefeitura de Cascavel',uf:'PR',cargos:['Merendeiro','Médico'],remuneracao_maxima:30000,url:'https://example.com/catalogo'});assert.equal(e.cityId,'4104808');assert.equal(e.salary,undefined);assert.equal(e.kind,'publication');assert.equal(C.eligible(e,p).group,1)});
test('QAPI mantém datas livres como texto',()=>{const q=A.qapiMap({_id:'z',orgao:{nome:'Prefeitura de Cascavel'},website:'https://example.com',fimInscricao:'10 de maio',remuneracao:'até R$ 5 mil'});assert.equal(q.deadlineText,'10 de maio');assert.equal(q.salary,undefined)});
test('PCI somente links de notícia PR com menção de seleção',()=>{const h='<a href="/noticias/cascavel">Prefeitura de Cascavel - PR abre concurso público</a><a href="/noticias/sao-paulo">SP concurso público</a>';assert.equal(A.pciParse(h).length,1)});
test('AMP respeita circulação e título',()=>{const h='<h2>EDITAL DE CONCURSO PÚBLICO</h2><p>Prefeitura de Cascavel</p><p>Circulação 29/12/2026</p><a href="/amp/materia/a">Abrir matéria</a>';assert.equal(A.ampParse(h,'2026-12-29','https://www.diariomunicipal.com.br/amp/pesquisar').length,1);assert.equal(A.ampParse(h,'2026-12-28','https://www.diariomunicipal.com.br/amp/pesquisar').length,0)});
test('DIOE suplemento explicitamente datado',()=>{const h='<table><tr><td>29/12/2026</td><td>Suplemento de Concursos Públicos</td><td><a href="/arquivo.pdf">PDF</a></td></tr></table>';assert.equal(A.dioeParse(h,'2026-12-29','https://example.com').length,1)});
test('feed recusa URLs inseguras, datas diversas e tipos inválidos',()=>{const a={title:'Cargo',city:'Cascavel',id:'x',date:'2026-12-29',url:'https://example.com'};assert.equal(C.validateFeed({schemaVersion:1,items:[a,{...a,id:'bad',url:'javascript:alert(1)'},{...a,id:'old',date:'2026-12-28'}]},a.date).length,1)});
test('cidade recuperada somente de órgão municipal explicitamente identificado',()=>{
 const unknown={city:'Localidade a confirmar',title:'Câmara de Paranaguá - PR abre concurso público'};
 assert.equal(C.resolveCity(unknown,p).city,'Paranaguá');
 const city=C.resolveCity({city:'Localidade a confirmar',title:'Prefeitura de Cascavel - PR abre concurso público'},p);assert.equal(city.cityId,'4104808');
 assert.equal(C.resolveCity({city:'Localidade a confirmar',title:'Concurso em região próxima de Cascavel'},p).city,'Localidade a confirmar');
 assert.equal(C.order([{id:'l',city:'Localidade a confirmar',title:'Prefeitura Municipal de Santa Tereza do Oeste - PR abre concurso',kind:'publication'}],p)[0].rank.m.distance,0);
});

test('raio usa coordenadas municipais e afasta Paranaguá mesmo com salário maior',()=>{
 const p=C.settings({home:'Santa Tereza do Oeste',radius:100,education:'medio'});
 const near={id:'near',title:'Prefeitura de Cascavel - PR abre concurso',city:'Localidade a confirmar',uf:'PR',kind:'publication',salary:1500};
 const far={id:'far',title:'Câmara de Paranaguá - PR abre concurso público',city:'Localidade a confirmar',uf:'PR',kind:'publication',salary:30000};
 const unknown={id:'unknown',title:'Publicação sem localidade',city:'Localidade a confirmar',uf:'PR',kind:'publication'};
 const ordered=C.order([far,unknown,near],p);assert.deepEqual(ordered.map(x=>x.id),['near','unknown','far']);assert.equal(ordered[0].rank.m.distanceBasis,'straight');assert.ok(ordered[0].rank.m.distance<50);assert.ok(ordered[2].rank.m.distance>500);
 const old=C.settings({home:'Oeste do Paraná'});assert.ok(C.order([far],old)[0].rank.m.distance>500);
 const custom=C.settings({home:'Santa Tereza do Oeste',cities:[{id:'4118204',name:'Paranaguá',distance:666}]});assert.equal(C.order([far],custom)[0].rank.m.distance,666);assert.equal(C.order([far],custom)[0].rank.m.distanceBasis,'manual');
});

test('período de inscrição é comparado à data atual, não ao andamento nem à publicação',()=>{
 const now='2026-12-29';
 assert.equal(C.registrationState({date:'2026-12-29',deadline:'2026-10-29',registrationStatus:'em andamento'},now).state,'closed');
 assert.equal(C.registrationState({registrationStart:'2027-01-02',deadline:'2027-01-12'},now).state,'future');
 assert.equal(C.registrationState({registrationStart:'2026-12-15',deadline:now},now).state,'open');
 assert.equal(C.registrationState({deadline:'2027-01-02'},now).state,'valid');
 assert.equal(C.registrationState({registrationStatus:'Inscrições encerradas'},now).state,'closed');
 assert.equal(C.registrationState({registrationStatus:'Inscrições abertas'},now).state,'open');
 assert.equal(C.registrationState({registrationStatus:'em andamento'},now).state,'unknown');
 assert.equal(C.registrationState({registrationStart:'2027-01-02',deadline:'2026-12-20'},now).state,'unknown');
 assert.equal(C.registrationDate('29/12/2026'),now);
 assert.equal(C.registrationDate('até 29 de dezembro de 2026'),now);
 assert.equal(C.registrationDate('2026-12-29T18:00:00-03:00'),now);
 assert.equal(C.registrationDate('31/02/2026'),null);
 assert.equal(C.registrationDate('27 de dezembro'),null);
 assert.equal(C.registrationDate('de 1 a 20 de janeiro de 2027'),null);
 assert.equal(C.registrationMatches({deadline:'2026-10-29'},'active',now),false);
 assert.equal(C.registrationMatches({deadline:'2026-10-29'},'all',now),true);
 assert.equal(C.registrationMatches({},'active',now),true);
 assert.equal(C.registrationMatches({},'confirmed',now),false);
 assert.equal(C.registrationMatches({deadline:now},'confirmed',now),true);
});

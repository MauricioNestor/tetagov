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
// Paraná municipal coordinates: kelvins/municipios-brasileiros (MIT; see docs/municipios-brasileiros-LICENSE.txt).
const prGeo=[["4100103","Abatiá",-23.3049,-50.3133],["4100202","Adrianópolis",-24.6606,-48.9922],["4100301","Agudos do Sul",-25.9899,-49.3343],["4100400","Almirante Tamandaré",-25.3188,-49.3037],["4100459","Altamira do Paraná",-24.7983,-52.7128],["4128625","Alto Paraíso",-26.1146,-52.7469],["4100608","Alto Paraná",-23.1312,-52.3189],["4100707","Alto Piquiri",-24.0224,-53.44],["4100509","Altônia",-23.8759,-53.8958],["4100806","Alvorada do Sul",-22.7813,-51.2297],["4100905","Amaporã",-23.0943,-52.7866],["4101002","Ampére",-25.9168,-53.4686],["4101051","Anahy",-24.6449,-53.1332],["4101101","Andirá",-23.0533,-50.2304],["4101150","Ângulo",-23.1946,-51.9154],["4101200","Antonina",-25.4386,-48.7191],["4101309","Antônio Olinto",-25.9804,-50.1972],["4101408","Apucarana",-23.55,-51.4635],["4101507","Arapongas",-23.4153,-51.4259],["4101606","Arapoti",-24.1548,-49.8285],["4101655","Arapuã",-24.3132,-51.7856],["4101705","Araruna",-23.9315,-52.5021],["4101804","Araucária",-25.5859,-49.4047],["4101853","Ariranha do Ivaí",-24.3857,-51.5839],["4101903","Assaí",-23.3697,-50.8459],["4102000","Assis Chateaubriand",-24.4168,-53.5213],["4102109","Astorga",-23.2318,-51.6668],["4102208","Atalaia",-23.1517,-52.0551],["4102307","Balsa Nova",-25.5804,-49.6291],["4102406","Bandeirantes",-23.1078,-50.3704],["4102505","Barbosa Ferraz",-24.0334,-52.004],["4102703","Barra do Jacaré",-23.116,-50.1842],["4102604","Barracão",-26.2502,-53.6324],["4102752","Bela Vista da Caroba",-25.8842,-53.6725],["4102802","Bela Vista do Paraíso",-22.9937,-51.1927],["4102901","Bituruna",-26.1607,-51.5518],["4103008","Boa Esperança",-24.2467,-52.7876],["4103024","Boa Esperança do Iguaçu",-25.6324,-53.2108],["4103040","Boa Ventura de São Roque",-24.8688,-51.6276],["4103057","Boa Vista da Aparecida",-25.4308,-53.4117],["4103107","Bocaiúva do Sul",-25.2066,-49.1141],["4103156","Bom Jesus do Sul",-26.1958,-53.5955],["4103206","Bom Sucesso",-23.7063,-51.7671],["4103222","Bom Sucesso do Sul",-26.0731,-52.8353],["4103305","Borrazópolis",-23.9366,-51.5875],["4103354","Braganey",-24.8173,-53.1218],["4103370","Brasilândia do Sul",-24.1978,-53.5275],["4103404","Cafeara",-22.789,-51.7142],["4103453","Cafelândia",-24.6189,-53.3207],["4103479","Cafezal do Sul",-23.9005,-53.5124],["4103503","Califórnia",-23.6566,-51.3574],["4103602","Cambará",-23.0423,-50.0753],["4103701","Cambé",-23.2766,-51.2798],["4103800","Cambira",-23.589,-51.5792],["4103909","Campina da Lagoa",-24.5893,-52.7976],["4103958","Campina do Simão",-25.0802,-51.8237],["4104006","Campina Grande do Sul",-25.3044,-49.0551],["4104055","Campo Bonito",-25.0294,-52.9939],["4104105","Campo do Tenente",-25.98,-49.6844],["4104204","Campo Largo",-25.4525,-49.529],["4104253","Campo Magro",-25.3687,-49.4501],["4104303","Campo Mourão",-24.0463,-52.378],["4104402","Cândido de Abreu",-24.5649,-51.3372],["4104428","Candói",-25.5758,-52.0409],["4104451","Cantagalo",-25.3734,-52.1198],["4104501","Capanema",-25.6691,-53.8055],["4104600","Capitão Leônidas Marques",-25.4816,-53.6112],["4104659","Carambeí",-24.9152,-50.0986],["4104709","Carlópolis",-23.4269,-49.7235],["4104808","Cascavel",-24.9573,-53.459],["4104907","Castro",-24.7891,-50.0108],["4105003","Catanduvas",-25.2044,-53.1548],["4105102","Centenário do Sul",-22.8188,-51.5973],["4105201","Cerro Azul",-26.0891,-52.8691],["4105300","Céu Azul",-25.1489,-53.8415],["4105409","Chopinzinho",-25.8515,-52.5173],["4105508","Cianorte",-23.6599,-52.6054],["4105607","Cidade Gaúcha",-23.3772,-52.9436],["4105706","Clevelândia",-26.4043,-52.3508],["4105805","Colombo",-25.2925,-49.2262],["4105904","Colorado",-22.8374,-51.9743],["4106001","Congonhinhas",-23.5493,-50.5569],["4106100","Conselheiro Mairinck",-23.623,-50.1707],["4106209","Contenda",-25.6788,-49.535],["4106308","Corbélia",-24.7971,-53.3006],["4106407","Cornélio Procópio",-23.1829,-50.6498],["4106456","Coronel Domingos Soares",-26.2277,-52.0356],["4106506","Coronel Vivida",-25.9767,-52.5641],["4106555","Corumbataí do Sul",-24.101,-52.1177],["4106803","Cruz Machado",-26.0166,-51.343],["4106571","Cruzeiro do Iguaçu",-25.6192,-53.1285],["4106605","Cruzeiro do Oeste",-23.7799,-53.0774],["4106704","Cruzeiro do Sul",-22.9624,-52.1622],["4106852","Cruzmaltina",-24.0132,-51.4563],["4106902","Curitiba",-25.4195,-49.2646],["4107009","Curiúva",-24.0362,-50.4576],["4107157","Diamante D'Oeste",-24.9419,-54.1052],["4107108","Diamante do Norte",-22.655,-52.8617],["4107124","Diamante do Sul",-25.035,-52.6768],["4107207","Dois Vizinhos",-25.7407,-53.057],["4107256","Douradina",-23.3807,-53.2918],["4107306","Doutor Camargo",-23.5582,-52.2178],["4128633","Doutor Ulysses",-24.5665,-49.4219],["4107405","Enéas Marques",-25.9445,-53.1659],["4107504","Engenheiro Beltrão",-23.797,-52.2659],["4107538","Entre Rios do Oeste",-24.7042,-54.2385],["4107520","Esperança Nova",-23.7238,-53.811],["4107546","Espigão Alto do Iguaçu",-25.4216,-52.8348],["4107553","Farol",-24.0958,-52.6217],["4107603","Faxinal",-24.0077,-51.3227],["4107652","Fazenda Rio Grande",-25.6624,-49.3073],["4107702","Fênix",-23.9135,-51.9805],["4107736","Fernandes Pinheiro",-25.4107,-50.5456],["4107751","Figueira",-23.8455,-50.4031],["4107850","Flor da Serra do Sul",-26.2523,-53.3092],["4107801","Floraí",-23.3178,-52.3029],["4107900","Floresta",-23.6031,-52.0807],["4108007","Florestópolis",-22.8623,-51.3882],["4108106","Flórida",-23.0847,-51.9546],["4108205","Formosa do Oeste",-24.2951,-53.3114],["4108304","Foz do Iguaçu",-25.5427,-54.5827],["4108452","Foz do Jordão",-25.7371,-52.1188],["4108320","Francisco Alves",-24.0667,-53.8461],["4108403","Francisco Beltrão",-26.0817,-53.0535],["4108502","General Carneiro",-26.425,-51.3172],["4108551","Godoy Moreira",-24.173,-51.9246],["4108601","Goioerê",-24.1835,-53.0248],["4108650","Goioxim",-25.1927,-51.9911],["4108700","Grandes Rios",-24.1466,-51.5094],["4108809","Guaíra",-24.085,-54.2573],["4108908","Guairaçá",-22.932,-52.6906],["4108957","Guamiranga",-25.1912,-50.8021],["4109005","Guapirama",-23.5203,-50.0407],["4109104","Guaporema",-23.3402,-52.7786],["4109203","Guaraci",-22.9694,-51.6504],["4109302","Guaraniaçu",-25.0968,-52.8755],["4109401","Guarapuava",-25.3902,-51.4623],["4109500","Guaraqueçaba",-25.3071,-48.3204],["4109609","Guaratuba",-25.8817,-48.5752],["4109658","Honório Serpa",-26.139,-52.3848],["4109708","Ibaiti",-23.8478,-50.1932],["4109757","Ibema",-25.1193,-53.0072],["4109807","Ibiporã",-23.2659,-51.0522],["4109906","Icaraíma",-23.3944,-53.615],["4110003","Iguaraçu",-23.1949,-51.8256],["4110052","Iguatu",-24.7153,-53.0827],["4110078","Imbaú",-24.448,-50.7533],["4110102","Imbituva",-25.2285,-50.5989],["4110201","Inácio Martins",-25.5704,-51.0769],["4110300","Inajá",-22.7509,-52.1995],["4110409","Indianópolis",-23.4762,-52.6989],["4110508","Ipiranga",-25.0238,-50.5794],["4110607","Iporã",-24.0083,-53.706],["4110656","Iracema do Oeste",-24.4262,-53.3528],["4110706","Irati",-25.4697,-50.6493],["4110805","Iretama",-24.4253,-52.1012],["4110904","Itaguajé",-22.6183,-51.9674],["4110953","Itaipulândia",-25.1366,-54.3001],["4111001","Itambaracá",-23.0181,-50.4097],["4111100","Itambé",-23.6601,-51.9912],["4111209","Itapejara d'Oeste",-25.9619,-52.8152],["4111258","Itaperuçu",-25.2193,-49.3454],["4111308","Itaúna do Sul",-22.7289,-52.8874],["4111407","Ivaí",-25.0067,-50.857],["4111506","Ivaiporã",-24.2485,-51.6754],["4111555","Ivaté",-23.4072,-53.3687],["4111605","Ivatuba",-23.6187,-52.2203],["4111704","Jaboti",-23.7435,-50.0729],["4111803","Jacarezinho",-23.1591,-49.9739],["4111902","Jaguapitã",-23.1104,-51.5342],["4112009","Jaguariaíva",-24.2439,-49.7066],["4112108","Jandaia do Sul",-23.6011,-51.6448],["4112207","Janiópolis",-24.1401,-52.7784],["4112306","Japira",-23.8142,-50.1422],["4112405","Japurá",-23.4693,-52.5557],["4112504","Jardim Alegre",-24.1809,-51.6902],["4112603","Jardim Olinda",-22.5523,-52.0503],["4112702","Jataizinho",-23.2578,-50.9777],["4112751","Jesuítas",-24.3839,-53.3849],["4112801","Joaquim Távora",-23.4987,-49.909],["4112900","Jundiaí do Sul",-23.4357,-50.2496],["4112959","Juranda",-24.4209,-52.8413],["4113007","Jussara",-23.6219,-52.4693],["4113106","Kaloré",-23.8188,-51.6687],["4113205","Lapa",-25.7671,-49.7168],["4113254","Laranjal",-24.8862,-52.47],["4113304","Laranjeiras do Sul",-25.4077,-52.4109],["4113403","Leópolis",-23.0818,-50.7511],["4113429","Lidianópolis",-24.11,-51.6506],["4113452","Lindoeste",-25.2596,-53.5733],["4113502","Loanda",-22.9232,-53.1362],["4113601","Lobato",-23.0058,-51.9524],["4113700","Londrina",-23.304,-51.1691],["4113734","Luiziana",-24.2853,-52.269],["4113759","Lunardelli",-24.0821,-51.7368],["4113809","Lupionópolis",-22.755,-51.6601],["4113908","Mallet",-25.8806,-50.8173],["4114005","Mamborê",-24.317,-52.5271],["4114104","Mandaguaçu",-23.3458,-52.0944],["4114203","Mandaguari",-23.5446,-51.671],["4114302","Mandirituba",-25.777,-49.3282],["4114351","Manfrinópolis",-26.1441,-53.3113],["4114401","Mangueirinha",-25.9421,-52.1743],["4114500","Manoel Ribas",-24.5144,-51.6658],["4114609","Marechal Cândido Rondon",-24.557,-54.0571],["4114708","Maria Helena",-23.6158,-53.2053],["4114807","Marialva",-23.4843,-51.7928],["4114906","Marilândia do Sul",-23.7425,-51.3137],["4115002","Marilena",-22.7336,-53.0402],["4115101","Mariluz",-24.0089,-53.1432],["4115200","Maringá",-23.4205,-51.9333],["4115309","Mariópolis",-26.355,-52.5532],["4115358","Maripá",-24.42,-53.8286],["4115408","Marmeleiro",-26.1472,-53.0267],["4115457","Marquinho",-25.112,-52.2497],["4115507","Marumbi",-23.7058,-51.6404],["4115606","Matelândia",-25.2496,-53.9935],["4115705","Matinhos",-25.8237,-48.549],["4115739","Mato Rico",-24.6995,-52.1454],["4115754","Mauá da Serra",-23.8988,-51.2277],["4115804","Medianeira",-25.2977,-54.0943],["4115853","Mercedes",-24.4538,-54.1618],["4115903","Mirador",-23.255,-52.7761],["4116000","Miraselva",-22.9657,-51.4846],["4116059","Missal",-25.0919,-54.2477],["4116109","Moreira Sales",-24.0509,-53.0102],["4116208","Morretes",-25.4744,-48.8345],["4116307","Munhoz de Melo",-23.1487,-51.7737],["4116406","Nossa Senhora das Graças",-22.9129,-51.7978],["4116505","Nova Aliança do Ivaí",-23.1763,-52.6032],["4116604","Nova América da Colina",-23.3308,-50.7168],["4116703","Nova Aurora",-24.5289,-53.2575],["4116802","Nova Cantu",-24.6723,-52.5661],["4116901","Nova Esperança",-23.182,-52.2031],["4116950","Nova Esperança do Sudoeste",-25.9004,-53.2618],["4117008","Nova Fátima",-23.4324,-50.5665],["4117057","Nova Laranjeiras",-25.3054,-52.5447],["4117107","Nova Londrina",-22.7639,-52.9868],["4117206","Nova Olímpia",-23.4703,-53.0898],["4117255","Nova Prata do Iguaçu",-25.6309,-53.3469],["4117214","Nova Santa Bárbara",-23.5865,-50.7598],["4117222","Nova Santa Rosa",-24.4693,-53.9552],["4117271","Nova Tebas",-24.438,-51.9454],["4117297","Novo Itacolomi",-23.7631,-51.5079],["4117305","Ortigueira",-24.2058,-50.9185],["4117404","Ourizona",-23.4053,-52.1964],["4117453","Ouro Verde do Oeste",-24.7933,-53.9043],["4117503","Paiçandu",-23.4555,-52.046],["4117602","Palmas",-26.4839,-51.9888],["4117701","Palmeira",-25.4257,-50.007],["4117800","Palmital",-24.8853,-52.2029],["4117909","Palotina",-24.2868,-53.8404],["4118006","Paraíso do Norte",-23.2824,-52.6054],["4118105","Paranacity",-22.9297,-52.1549],["4118204","Paranaguá",-25.5161,-48.5225],["4118303","Paranapoema",-22.6412,-52.0905],["4118402","Paranavaí",-23.0816,-52.4617],["4118451","Pato Bragado",-24.6271,-54.2265],["4118501","Pato Branco",-26.2292,-52.6706],["4118600","Paula Freitas",-26.2105,-50.931],["4118709","Paulo Frontin",-26.0466,-50.8304],["4118808","Peabiru",-23.914,-52.3431],["4118857","Perobal",-23.8949,-53.4098],["4118907","Pérola",-23.8039,-53.6834],["4119004","Pérola d'Oeste",-25.8278,-53.7433],["4119103","Piên",-26.0965,-49.4336],["4119152","Pinhais",-25.4429,-49.1927],["4119251","Pinhal de São Bento",-26.0324,-53.482],["4119202","Pinhalão",-23.7982,-50.0536],["4119301","Pinhão",-25.6944,-51.6536],["4119400","Piraí do Sul",-24.5306,-49.9433],["4119509","Piraquara",-25.4422,-49.0624],["4119608","Pitanga",-24.7588,-51.7596],["4119657","Pitangueiras",-23.2281,-51.5873],["4119707","Planaltina do Paraná",-23.0101,-52.9162],["4119806","Planalto",-25.7211,-53.7642],["4119905","Ponta Grossa",-25.0916,-50.1668],["4119954","Pontal do Paraná",-25.6735,-48.5111],["4120002","Porecatu",-22.7537,-51.3795],["4120101","Porto Amazonas",-25.54,-49.8946],["4120150","Porto Barreiro",-25.5477,-52.4067],["4120200","Porto Rico",-22.7747,-53.2677],["4120309","Porto Vitória",-26.1674,-51.231],["4120333","Prado Ferreira",-23.0357,-51.4429],["4120358","Pranchita",-26.0209,-53.7397],["4120408","Presidente Castelo Branco",-23.2782,-52.1536],["4120507","Primeiro de Maio",-22.8517,-51.0293],["4120606","Prudentópolis",-25.2111,-50.9754],["4120655","Quarto Centenário",-24.2775,-53.0759],["4120705","Quatiguá",-23.5671,-49.916],["4120804","Quatro Barras",-25.3673,-49.0763],["4120853","Quatro Pontes",-24.5752,-53.9759],["4120903","Quedas do Iguaçu",-25.4492,-52.9102],["4121000","Querência do Norte",-23.0838,-53.483],["4121109","Quinta do Sol",-23.8533,-52.1309],["4121208","Quitandinha",-25.8734,-49.4973],["4121257","Ramilândia",-25.1195,-54.023],["4121307","Rancho Alegre",-23.0676,-50.9145],["4121356","Rancho Alegre D'Oeste",-24.3065,-52.9552],["4121406","Realeza",-25.7711,-53.526],["4121505","Rebouças",-25.6232,-50.6877],["4121604","Renascença",-26.1588,-52.9703],["4121703","Reserva",-24.6492,-50.8466],["4121752","Reserva do Iguaçu",-25.8319,-52.0272],["4121802","Ribeirão Claro",-23.1941,-49.7597],["4121901","Ribeirão do Pinhal",-23.4091,-50.3601],["4122008","Rio Azul",-25.7306,-50.7985],["4122107","Rio Bom",-23.7606,-51.4122],["4122156","Rio Bonito do Iguaçu",-25.4874,-52.5292],["4122172","Rio Branco do Ivaí",-24.3244,-51.3187],["4122206","Rio Branco do Sul",-25.1892,-49.3115],["4122305","Rio Negro",-26.095,-49.7982],["4122404","Rolândia",-23.3101,-51.3659],["4122503","Roncador",-24.5958,-52.2716],["4122602","Rondon",-23.412,-52.7659],["4122651","Rosário do Ivaí",-24.2682,-51.272],["4122701","Sabáudia",-23.3155,-51.555],["4122800","Salgado Filho",-26.1777,-53.3631],["4122909","Salto do Itararé",-23.6074,-49.6354],["4123006","Salto do Lontra",-25.7813,-53.3135],["4123105","Santa Amélia",-23.2654,-50.4288],["4123204","Santa Cecília do Pavão",-23.5201,-50.7835],["4123303","Santa Cruz de Monte Castelo",-22.9582,-53.2949],["4123402","Santa Fé",-23.04,-51.808],["4123501","Santa Helena",-24.8585,-54.336],["4123600","Santa Inês",-22.6376,-51.9024],["4123709","Santa Isabel do Ivaí",-23.0025,-53.1989],["4123808","Santa Izabel do Oeste",-25.8217,-53.4801],["4123824","Santa Lúcia",-25.4104,-53.5638],["4123857","Santa Maria do Oeste",-24.9377,-51.8696],["4123907","Santa Mariana",-23.1465,-50.5167],["4123956","Santa Mônica",-23.108,-53.1103],["4124020","Santa Tereza do Oeste",-25.0543,-53.6274],["4124053","Santa Terezinha de Itaipu",-25.4391,-54.402],["4124004","Santana do Itararé",-23.7587,-49.6293],["4124103","Santo Antônio da Platina",-23.2959,-50.0815],["4124202","Santo Antônio do Caiuá",-22.7351,-52.344],["4124301","Santo Antônio do Paraíso",-23.4969,-50.6455],["4124400","Santo Antônio do Sudoeste",-26.0737,-53.7251],["4124509","Santo Inácio",-22.6957,-51.7969],["4124608","São Carlos do Ivaí",-23.3158,-52.4761],["4124707","São Jerônimo da Serra",-23.7218,-50.7475],["4124806","São João",-25.8214,-52.7252],["4124905","São João do Caiuá",-22.8535,-52.3411],["4125001","São João do Ivaí",-23.9833,-51.8215],["4125100","São João do Triunfo",-25.683,-50.2949],["4125209","São Jorge d'Oeste",-25.7085,-52.9204],["4125308","São Jorge do Ivaí",-23.4336,-52.2929],["4125357","São Jorge do Patrocínio",-23.7647,-53.8823],["4125407","São José da Boa Vista",-23.9122,-49.6577],["4125456","São José das Palmeiras",-24.8369,-54.0572],["4125506","São José dos Pinhais",-25.5313,-49.2031],["4125555","São Manoel do Paraná",-23.3941,-52.6454],["4125605","São Mateus do Sul",-25.8677,-50.384],["4125704","São Miguel do Iguaçu",-25.3492,-54.2405],["4125753","São Pedro do Iguaçu",-24.9373,-53.8521],["4125803","São Pedro do Ivaí",-23.8634,-51.8568],["4125902","São Pedro do Paraná",-22.8239,-53.2241],["4126009","São Sebastião da Amoreira",-23.4656,-50.7625],["4126108","São Tomé",-23.5349,-52.5901],["4126207","Sapopema",-23.9078,-50.5801],["4126256","Sarandi",-23.4441,-51.876],["4126272","Saudade do Iguaçu",-25.6917,-52.6184],["4126306","Sengés",-24.1129,-49.4616],["4126355","Serranópolis do Iguaçu",-25.3799,-54.0518],["4126405","Sertaneja",-23.0361,-50.8317],["4126504","Sertanópolis",-23.0571,-51.0399],["4126603","Siqueira Campos",-23.6875,-49.8304],["4126652","Sulina",-25.7066,-52.7299],["4126678","Tamarana",-23.7204,-51.0991],["4126702","Tamboara",-23.2036,-52.4743],["4126801","Tapejara",-23.7315,-52.8735],["4126900","Tapira",-23.3193,-53.0684],["4127007","Teixeira Soares",-25.3701,-50.4571],["4127106","Telêmaco Borba",-24.3245,-50.6176],["4127205","Terra Boa",-23.7683,-52.447],["4127304","Terra Rica",-22.7111,-52.6188],["4127403","Terra Roxa",-24.1575,-54.0988],["4127502","Tibagi",-24.5153,-50.4176],["4127601","Tijucas do Sul",-25.9311,-49.195],["4127700","Toledo",-24.7246,-53.7412],["4127809","Tomazina",-23.7796,-49.9499],["4127858","Três Barras do Paraná",-25.4185,-53.1833],["4127882","Tunas do Paraná",-24.9731,-49.0879],["4127908","Tuneiras do Oeste",-23.8648,-52.8769],["4127957","Tupãssi",-24.5879,-53.5105],["4127965","Turvo",-25.0437,-51.5282],["4128005","Ubiratã",-24.5393,-52.9865],["4128104","Umuarama",-23.7656,-53.3201],["4128203","União da Vitória",-26.2273,-51.0873],["4128302","Uniflor",-23.0868,-52.1573],["4128401","Uraí",-23.2,-50.7939],["4128534","Ventania",-24.2458,-50.2376],["4128559","Vera Cruz do Oeste",-25.0577,-53.8771],["4128609","Verê",-25.8772,-52.9051],["4128658","Virmond",-25.3829,-52.1987],["4128708","Vitorino",-26.2683,-52.7843],["4128500","Wenceslau Braz",-23.8742,-49.8032],["4128807","Xambrê",-23.7364,-53.4884]];
const defaults={home:'Santa Tereza do Oeste', radius:100, costKm:0.50, speed:65, daysMonth:22, daysWeek:5, education:'', technical:'', degrees:'', licenses:[], credentials:'', experience:'', weights:{salary:30,distance:20,stability:25,hours:15,career:10}, targetSalary:3500,targetHours:30,contracts:['stat','clt','temp'],cities,mode:'demo',feedUrl:'https://raw.githubusercontent.com/MauricioNestor/tetagov/feed/data/{date}.json',sourceQD:true,sourceEDB:true,notificationsEnabled:true,notificationHours:1,hideUnknown:true,hideOutsideRadius:false,registrationFilter:'active'};
const levels={fundamental:1,medio:2,superior:3,pos:4};
const levelLabels={fundamental:'Fundamental completo',medio:'Ensino médio completo',tecnico:'Curso técnico',superior:'Superior completo',pos:'Pós-graduação'};
const contractLabels={stat:'Estatutário',clt:'Emprego público CLT',temp:'Temporário'};
const groups=['compatível','indeterminado','incompatível'];
const clamp=x=>Math.max(0,Math.min(1,x));
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const geoById=new Map(prGeo.map(row=>[row[0],row]));
const geoByName=new Map(prGeo.map(row=>[norm(row[1]),row]));
const list=x=>String(x??'').split(/[;\n,]/).map(norm).filter(Boolean);
const value=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const clone=x=>JSON.parse(JSON.stringify(x));
const money=x=>x==null?'Não informado':x.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const localDate=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const shift=(iso,delta)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+delta);return localDate(d);};
const fmtDate=s=>s&&/^\d{4}-\d{2}-\d{2}$/.test(s)?new Date(s+'T12:00:00').toLocaleDateString('pt-BR'):'Não informado';
// Calendar dates from public sources: reject invalid and ambiguous dates.
function registrationDate(raw){
 if(typeof raw!=='string')return null;const s=raw.trim();
 let m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/),y,month,d;
 if(m){[y,month,d]=m.slice(1).map(Number)}else{
  m=s.match(/^(?:at[eé]\s+)?(\d{1,2})\/(\d{1,2})\/(\d{4})$/i);
  if(m){[d,month,y]=m.slice(1).map(Number)}else{
   m=norm(s).match(/^(?:ate\s+)?(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})$/);
   if(!m)return null;d=Number(m[1]);month=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'].indexOf(m[2])+1;y=Number(m[3]);
  }
 }
 if(y<1900||y>2200||month<1||month>12||d<1||d>31)return null;
 const date=new Date(Date.UTC(y,month-1,d));if(date.getUTCFullYear()!==y||date.getUTCMonth()!==month-1||date.getUTCDate()!==d)return null;
 return String(y)+'-'+String(month).padStart(2,'0')+'-'+String(d).padStart(2,'0');
}
function registrationState(o,reference=localDate()){
 const now=registrationDate(reference)||localDate(), start=registrationDate(o.registrationStart), end=registrationDate(o.deadline)||registrationDate(o.deadlineText), explicit=norm(o.registrationStatus||'').replace(/[ _-]+/g,' ').trim();
 // Generic statuses such as 'em andamento' describe the contest, not the application window.
 const closed=/^(?:inscricoes? )?(?:encerrad[oa]s?|fechad[oa]s?|finalizad[oa]s?)$/.test(explicit);
 const opened=/^(?:inscricoes? )?(?:abert[oa]s?|em aberto)$/.test(explicit);
 const future=/^(?:inscricoes? )?(?:previst[oa]s?|futur[oa]s?|a iniciar)$/.test(explicit);
 if(start&&end&&start>end)return {state:'unknown',start,end};
 if(end&&end<now)return {state:'closed',start,end};
 if(closed)return {state:'closed',start,end};
 if(start&&start>now)return {state:'future',start,end};
 if(end)return {state:start||opened?'open':'valid',start,end};
 if(future&&!start)return {state:'future',start,end};
 if(opened)return {state:'open',start,end};
 return {state:'unknown',start,end};
}
function registrationMatches(o,filter='active',reference=localDate()){
 if(filter==='all')return true;const {state}=registrationState(o,reference);
 return state!=='closed'&&(filter!=='confirmed'||state!=='unknown');
}
const isHttps=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
function settings(raw={}){
 return {...clone(defaults),...raw,registrationFilter:['active','confirmed','all'].includes(raw.registrationFilter)?raw.registrationFilter:defaults.registrationFilter,weights:{...defaults.weights,...raw.weights},cities:Array.isArray(raw.cities)?raw.cities:clone(cities),licenses:Array.isArray(raw.licenses)?raw.licenses:clone(defaults.licenses),contracts:Array.isArray(raw.contracts)?raw.contracts:clone(defaults.contracts)};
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
 const located=geoById.get(String(o.cityId||''))||(o.uf==='PR'?geoByName.get(norm(o.city)):null);
 if(located)return {...o,city:located[1],cityId:located[0]};
 const missing=!o.city||/^(localidade a confirmar|município não informado|paraná)$/i.test(o.city);
 if(!missing)return o;
 const candidates=[o.organization,o.title].filter(x=>typeof x==='string');
 for(const raw of candidates){
  let m=raw.match(/(?:Prefeitura(?: Municipal)?|Câmara(?: Municipal)?|Município) de\s+(.+?)\s*[-–—]\s*(?:PR|Paraná)\b/i);
  if(!m&&raw===o.organization)m=raw.match(/^(?:Prefeitura(?: Municipal)?|Câmara(?: Municipal)?|Município) de\s+([^,;()]+)$/i);
  if(!m)continue;
  const name=m[1].trim();if(!name||name.length>70||/\b(concurso|processo seletivo|edital)\b/i.test(name))continue;
  const c=p.cities.find(x=>norm(x.name)===norm(name)),g=geoByName.get(norm(name));
  return {...o,city:c?.name||g?.[1]||name,cityId:c?.id||g?.[0]||o.cityId,cityInferred:true};
 }
 return o;
}
function distanceMetric(o,p){
 const c=p.cities.find(c=>o.cityId&&c.id===o.cityId)||p.cities.find(c=>norm(c.name)===norm(o.city));const d=value(c?.distance)??value(o.distance);
 if(d!=null)return {distance:d,distanceBasis:'manual'};
 const legacy=norm(p.home)==='oeste do parana';
 const origin=geoById.get(String(p.home))||geoByName.get(norm(p.home))||(legacy?geoById.get(p.cities.find(x=>value(x.distance)===0)?.id||'4124020'):null);
 const dest=geoById.get(String(o.cityId||''))||((o.uf==='PR'||c)?geoByName.get(norm(o.city)):null);
 if(!origin||!dest)return {distance:null,distanceBasis:null};
 const rad=x=>x*Math.PI/180, dlat=rad(dest[2]-origin[2]),dlon=rad(dest[3]-origin[3]);
 const h=Math.sin(dlat/2)**2+Math.cos(rad(origin[2]))*Math.cos(rad(dest[2]))*Math.sin(dlon/2)**2;
 return {distance:Math.round(6371*2*Math.asin(Math.sqrt(Math.min(1,h)))),distanceBasis:'straight'};
}
function distanceOf(o,p){return distanceMetric(o,p).distance}
function radiusGroup(o,p){const d=o.rank.m.distance;return d==null?1:d>(value(p.radius)||100)?2:0}
function metrics(o,p){
 const salary=value(o.salary),benefits=value(o.benefits),deductions=value(o.deductions),hours=value(o.hours),{distance,distanceBasis}=distanceMetric(o,p);
 const days=value(o.daysWeek)||value(p.daysWeek)||5, month=value(p.daysMonth)||22, cost=value(p.costKm)??0, speed=value(p.speed)||65;
 const transport=distance==null?null:distance*2*month*cost;
 const grossTotal=salary==null?null:salary+(benefits??0);
 // Label estimate as gross if deductions absent; never label it net.
 const effective=grossTotal==null||transport==null?null:grossTotal-(deductions??0)-transport;
 const workHours=hours>0?hours/days*month:null;
 const travelHours=distance==null?null:distance*2*month/speed;
 return {salary,benefits,deductions,hours,distance,distanceBasis,transport,effective,estimatedWithoutDeductions:deductions==null,benefitsUnknown:benefits==null,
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
function order(items,p){return items.map(o=>resolveCity(o,p)).map(o=>({...o,rank:ranking(o,p)})).sort((a,b)=>a.rank.compat.group-b.rank.compat.group||radiusGroup(a,p)-radiusGroup(b,p)||(b.rank.score??-1)-(a.rank.score??-1)||b.rank.coverage-a.rank.coverage||String(a.title).localeCompare(String(b.title),'pt-BR')||String(a.id).localeCompare(String(b.id)));}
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
return {criteria,cities,defaults,settings,levels,levelLabels,contractLabels,groups,value,money,localDate,shift,fmtDate,registrationDate,registrationState,registrationMatches,isHttps,eligible,metrics,ranking,order,resolveCity,safePublication,validateFeed,unique,demo};
});

# TetaGov · v0.1.2

Radar pessoal de concursos públicos, processos seletivos e publicações relacionadas. O app prioriza oportunidades pelas preferências do usuário, sem remover cargos incompatíveis.

## Experimentar agora
Abra `preview.html` no navegador. O modo inicial usa **dados inteiramente fictícios**. Feed diário, cards expansíveis, favoritos, compartilhamento, configurações e ordenação estão disponíveis na mesma interface usada na APK. A troca para fontes reais fica em Configurações → Fontes de dados. Não há cadastro.

## Gerar APK (Android)
Requisitos: Android Studio com Android SDK 35, JDK 17, Gradle 8.9; Node.js 20+ apenas para regerar a interface ou rodar testes.

1. Extraia o ZIP. Abra a pasta TetaGov no Android Studio e aguarde a sincronização do Gradle.
2. Em Build → Build APK(s), compile a variante debug. Também funciona com `gradle :app:assembleDebug` se Gradle 8.9 estiver instalado.
3. Saída: `app/build/outputs/apk/debug/app-debug.apk`.

Alternativa: importe a pasta como repositório privado GitHub com branch main. A action **Gerar APK** pode ser disparada manualmente; o artefato TetaGov-APK contém a APK debug.
A variante de produção é distribuída por GitHub Releases; não há publicação em loja. Veja a configuração de assinatura abaixo.

A interface é HTML/CSS/JS local em uma Activity Java. A ponte Android executa HTTPS sem depender de CORS, abre fontes no navegador e compartilha textos pelo seletor do Android. A APK não usa bibliotecas de UI externas. O perfil permanece no armazenamento local.

## Fontes
| Fonte | Estratégia | Dependências/limitações |
|---|---|---|
| Querido Diário | API `/gazettes`, direto no app e no coletor | Cidades por código IBGE; diários não são editais exclusivamente; cobertura variável |
| Editais do Brasil | Catálogo aberto `/concursos.json`, no app e coletor; API autenticada opcional no coletor | Esquema do catálogo aberto precisa ser confirmado em uso real; nunca apresenta salário máximo do edital como salário do cargo |
| QAPI | `/api/concursos` no coletor | Chave e opt-in de cobrança; paginação limitada; requisitos e valores textuais preservados |
| PCI Concursos | Parser de links de notícias da região Sul referentes ao PR | HTML público, respeita verificação conservadora de robots; pode precisar adaptação; notícia não equivale a edital |
| Diário Municipal AMP | Pesquisa pública por período e termos e parser de links de matéria | Primeira página por termo; parser experimental; caso não seja reconhecido, status parcial ou manual |
| DIOE Paraná | Parser experimental das edições mais recentes | Procura suplemento com data explícita; não cobre toda a pesquisa histórica |
| Dados.gov.br | Busca de catálogo por “concurso público” | Pode exigir chave; metadados de bases não são cargos e ficam separados no status da coleta |
| Outros portais municipais | Configurador de listagens HTML públicas em `collector/config.json` | Cadastre o URL e a cidade; parser de links com títulos relevantes, sem garantia de cobertura |

URLs documentais: https://docs.queridodiario.ok.org.br/pt-br/latest/utilizando/api-publica.html ; https://editaisdobrasil.com/desenvolvedores/docs ; https://qapi.otunac.com/docs/concursos ; https://www.pciconcursos.com.br/noticias/sul/ ; https://www.diariomunicipal.com.br/amp/pesquisar ; https://www.documentos.dioe.pr.gov.br/dioe/localizar.do ; https://dados.gov.br/swagger-ui/index.html .

O modo direto consulta QD e catálogo aberto EDB. Para incluir todas as outras fontes, execute o coletor Node.js 20+ (sem dependências npm). Chaves ficam somente no ambiente do coletor.

```sh
node collector/collect.cjs
# ou uma data ISO:
node collector/collect.cjs 2026-12-29
```

Para ativar APIs autenticadas, configure EDB_KEY, QAPI_KEY e/ou DADOS_GOV_KEY conforme necessário. EDB/QAPI só fazem chamadas pagas quando ENABLE_PAID=1. O limite maxPaidPages é 1 por padrão e pode ser ajustado conscientemente; não há cobrança automática no app. Dados.gov.br tem chave opcional na implementação. Não compartilhe as chaves nem coloque-as nos arquivos JSON.
O workflow **Atualizar feed público** roda a cada seis horas, por push ou manualmente. Publica apenas links e metadados mínimos na branch feed; não usa APIs pagas. O coletor local pode gerar arquivos completos para uso próprio. Confira os termos antes de distribuir dados.

O coletor gera `collector/out/data/YYYY-MM-DD.json` e `state.json`. O segundo guarda histórico de detecção local. O primeiro pode ser importado no app em Configurações → Fontes de dados ou hospedado por conta própria em HTTPS (idealmente privado conforme os termos das fontes). Informe a URL com `{date}` substituível, como https://seu-servidor.example/data/{date}.json. No navegador, o host precisa permitir CORS. Em caso de falha, o app preserva o cache e informa consulta parcial.

## Relevância
1. Compatíveis; 2. indeterminados; 3. incompatíveis. Cada grupo é ordenado pela nota ponderada. Distâncias manuais têm prioridade; o Paraná tem cálculo automático em linha reta entre municípios, sem presumir rota de estrada.
Pesos iniciais: remuneração 30, localização 20, estabilidade 25, jornada 15, carreira 10. Os pesos são relativos e normalizados. Informação ausente não vira 0; a cobertura da nota é mostrada à parte. Requisitos ambíguos ficam indeterminados. O valor por hora inclui opcionalmente o tempo de deslocamento. Descontos e benefícios desconhecidos não são inventados; a estimativa informa quando usa o bruto.

Para registros de catálogo sem data oficial, a data mostrada é a primeira detecção (não a publicação). O coletor guarda uma revisão quando o conteúdo de um registro sem data muda. Deduplicação exata por ID; cruzamento semântico entre fontes e extração completa de cargos de PDFs não estão implementados. Cargos individuais só aparecem quando a fonte estruturada os fornece no esquema documentado.

## Testes
```sh
node --test tests/*.test.cjs
node web/build.cjs
```
A suíte verifica relevância, compatibilidade, estimativas, parsers com fixtures e renderização/interações via simulação do DOM. O teste opcional `node tests/browser-check.cjs` usa Playwright e Chromium (ajuste CHROMIUM_PATH se necessário) e requer a dependência instalada.
A compilação Android, o layout em navegador real e as integrações em rede não puderam ser validados neste ambiente sem SDK, binário Chromium e acesso direto às APIs externas.

## Próximas etapas
- Validar cada integração com requisições reais e chaves autorizadas; registrar falhas, ajustar seletores HTML.
- Extrair tabelas de cargos, requisitos e salários dos editais, com página de evidência; tratar retificações e planos de carreira.
- Distâncias por rota; notificações de retificações e prazos.
- Hospedagem privada do feed, se desejado.

## Backend público deste repositório
Em `MauricioNestor/tetagov`, o workflow Atualizar feed público roda em push, a cada seis horas e por execução manual. Ele prepara e atualiza a branch `feed`, disponibilizando o JSON em:
https://raw.githubusercontent.com/MauricioNestor/tetagov/feed/data/YYYY-MM-DD.json

O Android inicia em modo real, com esta URL configurada. A prévia web permanece em modo demonstrativo, podendo ser alternada para real.
A branch pública contém apenas links e metadados mínimos de fontes públicas; não distribui trechos de diários, catálogos comerciais ou credenciais. Editais do Brasil é consultado diretamente no app pelo catálogo aberto. A API QAPI e os endpoints autenticados permanecem disponíveis no coletor local, mas não republicados no feed público. Os status parciais ou erros são exibidos conforme a consulta.
A configuração dos requisitos deve ser preenchida pelo usuário na primeira utilização real; nenhuma qualificação específica é presumida pela APK.

## Notificações (v0.1.1)
A Activity solicita a permissão do Android 13+ e registra um JobScheduler persistente de rede, configurável em Configurações → Notificações (padrão: 1 hora). O job lê o feed público da data corrente. A primeira leitura estabelece a referência; somente IDs novos são contados. Não há notificação para cada atualização manual. Os horários são aproximados e dependem das restrições de bateria e rede do Android. O alerta identifica registros de concurso, que ainda precisam ser conferidos. O histórico e a configuração permanecem na instalação local. A interface exibe falhas de fontes em formato curto e permanece navegável durante a coleta.

## Assinatura permanente e distribuição

A APK de produção é publicada em https://github.com/MauricioNestor/tetagov/releases/latest pelo workflow **Publicar APK release**. A primeira execução exige duas configurações secretas. A APK de debug continua disponível separadamente, sem acesso às credenciais de produção.

### Configuração única (Windows PowerShell)

Fora da pasta do repositório, em um diretório privado, com JDK instalado:

```powershell
keytool -genkeypair -v -keystore tetagov.p12 -storetype PKCS12 -alias tetagov -keyalg RSA -keysize 3072 -validity 36500
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path '.\tetagov.p12').Path)) | Set-Clipboard
```

Escolha uma senha forte e guarde-a em um gerenciador de senhas. O PKCS12 usa a mesma senha para a chave e o arquivo. Em https://github.com/MauricioNestor/tetagov/settings/secrets/actions crie dois **Repository secrets**:

- `TETAGOV_KEYSTORE_BASE64`: cole o conteúdo da área de transferência.
- `TETAGOV_KEYSTORE_PASSWORD`: senha escolhida acima.

Limpe a área de transferência (inclusive o histórico, se estiver ativado) e mantenha um backup privado e durável do arquivo e da senha. Nunca envie a chave ou a senha por chat, nem coloque no Git. Não gere uma chave nova a cada versão: perder a chave impede atualizar instalações existentes com a mesma identidade.

### Publicar

Abra https://github.com/MauricioNestor/tetagov/actions/workflows/release.yml e clique **Run workflow** na branch main. Para versões futuras, incremente `versionCode` e `versionName` em `app/build.gradle` e faça push de `app/build.gradle` em main (publicação automática), publique a tag correspondente ou execute o workflow manualmente em main. Não republique uma versão existente. Cada versão é publicada uma vez. A assinatura é verificada com apksigner antes da publicação; o SHA-256 também é publicado. A chave temporária é removida ao fim da compilação e não é um artefato nem entra no cache Gradle. Proteja o acesso de escrita ao repositório e revise alterações dos workflows.

A primeira instalação de release exige desinstalar a APK debug antiga se a assinatura for diferente (isso apaga as configurações locais). Depois, APKs de release assinadas com a mesma chave e com versionCode crescente podem ser instaladas por cima. Assinatura própria não garante que Play Protect deixe de mostrar avisos. Não é necessário publicar na Play Store.

A compilação release ainda não está validada até a primeira execução com os Secrets configurados.


## Enriquecimento de editais (v0.1.2)

O coletor consulta publicações individuais com prioridade para PCI Concursos, seguido das matérias AMP e portais configurados com acesso permitido. Extrai dados do título e do corpo HTML; identifica listas explícitas de cargos e tabelas com colunas reconhecíveis. Para um único edital PDF de abertura acessível, roda Poppler (`pdftotext -layout`) e tenta identificar tabelas de cargos. A faixa salarial global permanece texto do concurso, nunca é copiada como salário individual. Campos explícitos, inclusive taxa gratuita e zero vagas, permanecem distintos dos ausentes. Cada fato extraído tem URL, método e, quando aplicável, número da página PDF no campo `evidence`; os requisitos continuam incompletos até conferência humana. O registro original permanece disponível; os cargos têm IDs estáveis vinculados ao concurso, e a notificação conta o ID original.

O feed público inclui fatos estruturados e referências, mas não republica texto integral, PDFs ou catálogos de APIs comerciais. O coletor local também tenta enriquecer links oficiais acessíveis de outras fontes quando configuradas. Gazetas e suplementos com vários atos (Querido Diário e DIOE) não são interpretados como um edital único. A extração respeita limites de tamanho, tempo, hosts permitidos e regras de acesso; não contorna login, CAPTCHA ou verificação de segurança. PDFs escaneados (sem texto), tabelas complexas/multilinhas, retificações e anexos ambíguos exigem conferência. Nenhum OCR ou IA paga é usado. Os 35 primeiros números de página são processados por PDF; documentos textuais de tamanho superior ao limite não são processados. A coleta tem limite padrão de 45 publicações por execução, com dois workers e orçamento aproximado de quatro minutos para iniciar novas consultas. Defina `TETAGOV_ENRICH_LIMIT` de 1 a 60 no coletor local para ajustar o limite.

A UI oculta campos ausentes por padrão; Configurações → Exibição permite reexibi-los, sem afetar cálculo de relevância nem eliminar oportunidades. O feed continua no esquema 1 e a versão anterior pode ler os fatos novos; o filtro e a deduplicação de notificações requerem v0.1.2. Os testes incluem título/notícia, tabela HTML, PDF real gerado em teste, acesso bloqueado, divergência entre valores coletivos e individuais, zero/ausente e interface.


### Distância e raio
Os 399 municípios do Paraná têm coordenadas incorporadas à UI, provenientes de [kelvins/municipios-brasileiros](https://github.com/kelvins/municipios-brasileiros) (licença MIT incluída em `docs/municipios-brasileiros-LICENSE.txt`). A distância padrão é a distância geodésica aproximada entre o município de referência e o município da vaga, sem consulta de localização do aparelho. Distância manual tem prioridade. A referência padrão é Santa Tereza do Oeste; a configuração antiga “Oeste do Paraná” usa o município de distância manual zero. Municípios sem coordenadas reconhecidas ficam a conferir. Dentro de cada grupo de compatibilidade, dentro do raio vem primeiro, distância desconhecida em seguida, fora do raio depois, com a nota ponderada dentro de cada faixa. Configurações → Localização permite ocultar as vagas sabidamente fora do raio, desligado por padrão (salvos permanecem acessíveis). Valores de deslocamento calculados em linha reta são estimativas e não substituem rota rodoviária.

## TetaGov Web (GitHub Pages)

Endereço previsto: https://mauricionestor.github.io/tetagov/

O site compartilha o motor e a interface do Android, com navegação lateral no desktop, busca textual por cargo/município e layout responsivo. O build `node web/pages.cjs` gera apenas `dist/pages/index.html`, sem modificar o APK. O site começa em modo real, com feed público já existente e catálogo aberto EDB; a consulta direta ao Querido Diário fica desativada por padrão no navegador para evitar duplicidade, mas está nas configurações. As fontes diretas podem ter limitações CORS; o feed do coletor continua disponível independentemente delas. Perfil e favoritos ficam no armazenamento local de cada navegador/aparelho e não são sincronizados.

A primeira publicação requer ativar o GitHub Pages em Settings → Pages → Build and deployment → Source → GitHub Actions. Depois execute o workflow **Publicar TetaGov Web** em https://github.com/MauricioNestor/tetagov/actions/workflows/pages.yml. Alterações em `web/**` disparam novas publicações na branch main. Não é necessário configurar Secrets de assinatura Android para o site.

Testes: `node --test tests/*.test.cjs` cobre modos real/demonstração, busca e separação do build; `node web/pages.cjs && node tests/pages-browser-check.cjs` testa layout e interações em Chromium com feed simulado (requer Playwright e Chromium).

## Inscrições abertas ou futuras (v0.1.3)

O filtro de inscrições fica no próprio feed (Android e web) e é persistido localmente. A configuração padrão oculta as inscrições comprovadamente encerradas e deixa os prazos ausentes como **Prazo a confirmar**. A opção **Apenas abertas ou futuras confirmadas** oculta também os casos sem informação suficiente; **Todas, inclusive encerradas** reexibe todos. Favoritos permanecem acessíveis mesmo depois do encerramento. O prazo é comparado à data atual, inclusive no feed histórico; a data final é inclusiva. Datas brasileiras completas e datas ISO são aceitas. O status genérico "em andamento" não significa que inscrições estejam abertas. Registros com datas inconsistentes ficam a conferir. As notificações do Android continuam baseadas na descoberta de publicações.

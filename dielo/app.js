'use strict'
const D=window.DIELO, L=D.linhas, P=D.posts, find=s=>document.querySelector(s), app=find('#app')
const esc=s=>String(s??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]))
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
const img=(p,a='',c='')=>p?`<img class="${c}" loading="lazy" src="${esc(p)}" alt="${esc(a)}">`:''
const more=(url,name,cls='btn')=>`<a class="${cls}" href="${esc(url)}" ${url.startsWith('https:')?'rel="noopener noreferrer" target="_blank"':''}>${esc(name)}</a>`
const back=(s='Início',p='/')=>more('#'+p,'← '+s,'back')
const names={'/':'Início','/sobre':'Sobre','/produtos':'Produtos','/onde-encontrar':'Onde encontrar','/blog':'Blog','/contato':'Contato','/quero-vender':'Quero vender Diêlo','/trabalhe-conosco':'Trabalhe conosco','/politica-de-privacidade':'Política de privacidade','/mapa':'Mapa do site','/estudio':'Estudo 3D'}
const block=(r,id)=>D.rotas.find(o=>o.caminho===r).blocos.find(o=>o.id===id)
const images=(r,id)=>block(r,id)?.imagens||[]
const grid=(s,c='')=>`<div class="grid ${c}">${s}</div>`
const area=(s,c='')=>`<section class="wrap section ${c}">${s}</section>`
const title=(t,d='',k='Diêlo')=>`<div class="title"><small>${esc(k)}</small><h1>${esc(t)}</h1>${d?`<p>${esc(d)}</p>`:''}</div>`
const caption=(t,d='')=>`<h2>${esc(t)}</h2>${d?`<p>${esc(d)}</p>`:''}`
const intro=(t,d,k)=>area(title(t,d,k),'intro')
const listing=L.flatMap((l,j)=>l.itens.map((i,k)=>({...i,j,k,linha:l.nome})))
const nav=Object.entries(names).slice(1,6)
find('#nav').innerHTML=nav.map(([p,n])=>more('#'+p,n,'')).join('')
const modal=find('#modal'),menu=find('#menu')
menu.onclick=()=>{menu.setAttribute('aria-expanded',String(find('#nav').classList.toggle('open')))}
find('#close').onclick=()=>modal.close()
modal.onclick=ev=>{if(ev.target===modal)modal.close()}
function layered(arr,alt){
 return `<div class="layers">${arr.map((p,i)=>img(p,i?'':alt,'z'+i)).join('')}</div>`
}
function cards(rows=L){
 return grid(rows.map(l=>`<a class="card" href="#/produtos/${l.slug}"><div class="bg" style="--cor:${l.cor}">${layered(l.camadas,l.nome)}</div><div class="label">${esc(l.nome)} <span>↗</span></div></a>`).join(''),'families')
}
function products(rows){
 return grid(rows.map(i=>`<button class="card" data-item="${i.j},${i.k}"><div class="bg" style="--cor:${i.cor}">${layered([i.foto,...i.particulas],i.nome)}</div><small>${esc(i.linha)}</small><div class="label">${esc((i.sabores?'5 litros · 22 sabores':i.nome))}<span>+</span></div></button>`).join(''),'items')
}
function openItem(j,k){
 const l=L[j],i=l.itens[k]
 find('#inside').innerHTML=`<div class="detail"><div class="bg" style="--cor:${i.cor}">${layered([i.foto,...i.particulas],i.nome)}</div><div><small>${esc(l.nome)}</small>${caption(i.nome)}${more(i.alta,'Imagem em alta ↗')} ${more(l.fonte,'Conferir na Diêlo ↗','back')}</div></div>${i.sabores?'<h3>Sabores de 5 litros</h3><p>'+i.sabores.map(esc).join(' · ')+'</p>':''}<h3>Informações da embalagem</h3><p>Selecione uma ficha para ampliar. Confira a versão vigente no rótulo.</p><div class="sheets">${i.fichas.map((f,n)=>`<a href="${esc(f)}" target="_blank" rel="noopener">${img(f,'Ficha '+(n+1)+' de '+i.nome)}</a>`).join('')}</div>`
 modal.showModal();modal.scrollTop=0
}
function form(key,p){
 let f=D.formularios[key],labels={'newsletter':'Newsletter','formulario-seja-parceiro':'Revenda','contato.form-contato':'Atendimento','trabalhe-conosco.curriculo':'Currículo'}
 return `<details class="fields"><summary>${labels[key]} · ${f.campos.length} campos</summary><p>Estrutura do formulário original. O estudo não recebe dados.</p><ol>${f.campos.map(o=>`<li>${esc(o.campo)}${o.opcoes.length?' · '+esc(o.opcoes.slice(1).join(', ')):''}</li>`).join('')}</ol>${more(D.base+p,'Abrir formulário oficial ↗')}</details>`
}
function sales(){
 return area(`<div class="split"><div>${caption('Quer vender Diêlo?','O cadastro comercial reúne os dados da empresa e da pessoa de contato.')}${more('#/quero-vender','Conheça a revenda →')}</div><div>${form('formulario-seja-parceiro','/quero-vender')}</div></div>`)
}
function stats(){
 return `<div class="stats">${[['8 mil m²','parque fabril'],['+700','cidades'],['+6.200','clientes'],['+200','colaboradores'],['100','veículos']].map(([q,n])=>`<div><b>${q}</b>${n}</div>`).join('')}</div>`
}
function pdv(){
 return `<div class="tint">${area(`<div class="split"><div>${caption('Diêlo no ponto de venda','A marca apresenta dois equipamentos para exposição dos produtos, o freezer horizontal e a geladeira vertical.')}${more('#/quero-vender','Quero revender →')}</div><div class="fridges">${images('/','bloco-inovar-pdv').map(f=>img(f,'Equipamento comercial')).join('')}</div></div>`)}</div>`
}
function network(){return `<div class="links">${D.redes.map(([n,u])=>more(u,n+' ↗','back')).join('')}</div>`}
function posts(rows){
 return grid(rows.map(b=>`<a class="article" href="#/blog/${b.slug}">${img(b.imagem,'')}<small>${b.data} · ${b.tema}</small><h3>${esc(b.titulo)}</h3></a>`).join(''),'postgrid')
}
function home(){
 const photo=images('/','carroussel-home')[0]
 return `<section class="campaign"><h1 class="sr">Diêlo · Temporada de verão 2026/27</h1><a href="#/produtos"><img src="${photo}" alt="Dias Perfeitos de Verão · conhecer produtos da Diêlo"></a></section>`+
 area(`<div class="line"><div><small>Catálogo · 21 linhas</small>${caption('Qual é o seu sabor?')}</div>${more('#/produtos','Ver todas as linhas →','back')}</div><div class="shelf">${cards()}</div>`)+
 `<section class="factory" style="background-image:linear-gradient(90deg,#30080ac9,transparent),url('${images('/','mais-resultado-home')[0]}')"><div class="wrap">${caption('Da fábrica ao seu negócio','Com distribuição própria, a Diêlo abastece o varejo de Santa Catarina, Paraná e Rio Grande do Sul.')}${more('#/quero-vender','Conhecer a parceria →')}</div></section>`+
 area(stats(),'tight')+pdv()+area(`<div class="split"><div>${caption('A Diêlo','A história da família Mocelin começa em 1986. À produção de sorvetes e picolés, a indústria somou uma linha de açaí.')}${more('#/sobre','Conheça a história →','back')}</div><div><h3>Acompanhe a marca</h3>${network()}</div></div>`)+
 area(`<div class="line">${caption('Novidades')}${more('#/blog','Ver o blog →','back')}</div>${posts(P.slice(0,4))}${form('newsletter','/blog')}`)+sales()
}
function catalog(){
 return area(`${title('Todas as linhas','Pesquise por produto, sabor ou tamanho. Selecione a embalagem para abrir as fichas.','Catálogo · 21 linhas')}<input id="query" type="search" aria-label="Pesquisar no catálogo" placeholder="Experimente pistache, 500 ml ou açaí"><p id="count" aria-live="polite"></p><div id="results">${cards()}</div>`)+pdv()+sales()
}
function line(l){
 const j=L.indexOf(l),i=window.IDEIAS[l.slug]
 return area(`${back('Todas as linhas','/produtos')}<div class="banner">${img(l.capa,l.titulo)}</div>${l.slug==='potes-gelatos'?`<div class="line"><div><small>Lançamento</small>${caption('Uma gelateria em casa','Os seis sabores em 3D: role para abrir cada pote.')}</div>${more('gelatos.html','Ver o lançamento em 3D →')}</div>`:''}${title(l.nome,'Selecione um produto para ver as imagens, as informações da embalagem e o link em alta resolução.','Linha '+(j+1)+' de 21')}${products(listing.filter(v=>v.j===j))}<aside><small>Proposta 3D · conceito</small>${caption(i[0],i[1])}<p>${esc(i[2])}</p>${more('#/estudio/'+l.slug,'Explorar no estudo →','back')}</aside><div class="line">${caption('Outras linhas')}${more('#/produtos','Ver todas →','back')}</div><div class="shelf">${cards(L.filter(x=>x!==l))}</div>`)+pdv()+sales()
}
function blog(p){
 const n=Number(p.split('=')[1])||1
 return area(`${title('Blog','Arquivo de publicações de dezembro de 2023 a dezembro de 2026. As fichas trazem sínteses e links para os artigos completos.','28 publicações')}<div class="split feature">${img(P[0].imagem,'')}<div><small>Destaque · ${P[0].data}</small>${caption(P[0].titulo)}${more('#/blog/'+P[0].slug,'Abrir destaque →')}</div></div>${posts(P.slice((n-1)*12+1,n*12+1))}<div class="pages">${[1,2,3].map(k=>more('#/blog'+(k===1?'':'?page='+k),String(k),k===n?'btn':'back')).join('')}</div>${form('newsletter','/blog')}`)+sales()
}
function article(b){
 const match=L.find(l=>l.slug===b.conexao)
 return area(`${back('Blog','/blog'+(P.indexOf(b)>12?'?page='+Math.ceil(P.indexOf(b)/12):''))}<article class="story">${title(b.titulo,'',b.data+' · '+b.tema)}${img(b.imagem,b.titulo)}<h3>Síntese editorial</h3><p>${esc(b.resumo)}</p>${more(b.fonte,'Ler publicação na íntegra ↗')}<aside><small>Conexão sugerida</small>${more('#/'+(match?'produtos/':'')+b.conexao,(match?.nome||names['/'+b.conexao])+' →','back')}</aside></article>`)+sales()
}
function units(){return grid(D.unidades.map(u=>`<div class="unit"><small>${esc(u[1])}</small><h3>${esc(u[0])}</h3><p>${esc(u[2])}</p><b>${esc(u[3])}</b></div>`).join(''))}
function locationPage(){
 return area(`${title('Onde encontrar','Base pública da Diêlo consultada em 17/12/2026. A disponibilidade de cada sabor deve ser confirmada com a loja.','5.277 registros · 704 combinações de cidade e estado')}${units()}<section id="finder"><h2>Pontos de venda</h2><div class="filters"><select id="uf" aria-label="Estado"><option value="">Todos os estados</option><option value="PR">Paraná</option><option value="SC">Santa Catarina</option><option value="RS">Rio Grande do Sul</option></select><input type="search" placeholder="Cidade, loja ou bairro" aria-label="Cidade, loja ou bairro" id="shop"><button class="btn" id="reset">Limpar</button></div><p id="status" aria-live="polite"></p><div id="shops"></div><button id="load" class="btn">Mostrar mais</button></section>`)+sales()
}
function filterStores(){
 let limit=18,uf=find('#uf'),q=find('#shop')
 function update(reset=true){
  if(reset)limit=18
  const term=norm(q.value),rows=LOJAS.filter(x=>(!uf.value||uf.value===x[0])&&(!term||norm(x.slice(1,4).join(' ')).includes(term)))
  find('#status').textContent=rows.length?Math.min(limit,rows.length)+' de '+rows.length+' registros':'Nenhum registro encontrado. Experimente apenas a cidade.'
  find('#shops').innerHTML=grid(rows.slice(0,limit).map(([s,c,n,a,lat,lon])=>`<div class="unit"><small>${esc(c)} · ${s}</small><h3>${esc(n)}</h3><p>${esc(a)}</p>${more('https://www.google.com/maps/dir/?api=1&destination='+lat+','+lon,'Traçar rota ↗','back')}</div>`).join(''))
  find('#load').hidden=limit>=rows.length
 }
 q.oninput=uf.onchange=()=>update()
 find('#reset').onclick=()=>{q.value=uf.value='';update()}
 find('#load').onclick=()=>{limit+=18;update(false)}
 update()
}
function about(){
 const photos=images('/sobre','sobre.diferencial')
 return area(`${title('A história da Diêlo','Em 1986, a família Mocelin ampliou suas atividades em São Miguel do Oeste, no oeste catarinense. O negócio cresceu até atender os três estados do Sul com distribuição própria.','Sobre')}<div class="banner">${img(images('/sobre','banner-fixo')[0],'Diêlo')}</div>${stats()}<div class="split feature"><div>${caption('Da fábrica ao freezer','O portfólio de sorvetes e picolés ganhou uma família de açaís, com opções individuais e formatos para servir em maior volume.')}${more('#/produtos/acai','Linha Açaí →','back')}</div><div>${caption('Filme institucional','O site usa um vídeo incorporado na seção dedicada ao açaí.')}${more('https://www.youtube.com/watch?v=FYr4mhhKqio','Ver no YouTube ↗')}</div></div>${grid([
 ['Pesquisa e desenvolvimento','A equipe testa ingredientes e equipamentos para trabalhar sabor e textura.'],
 ['Matéria-prima','Na página institucional, a marca cita o uso de leite em pó integral em lugar do soro. Verifique a formulação de cada produto na ficha correspondente.'],
 ['Distribuição','A frota própria reúne 100 veículos. A matriz atende a região com o apoio das unidades de Itapema e Rolândia.']
 ].map(([t,d],i)=>`<div class="unit">${img(photos[i],'','icon')}<h3>${t}</h3><p>${d}</p></div>`).join(''))}`)+pdv()+sales()
}
function sell(){
 return area(`${title('Quero vender Diêlo','O formulário comercial solicita informações sobre o estabelecimento. A marca oferece variedade de produtos e equipamentos de exposição, com distribuição no Sul do Brasil.','Para o varejo')}${form('formulario-seja-parceiro','/quero-vender')}<div class="banner">${img(images('/quero-vender','banner-fixo')[0],'Revenda')}</div>${stats()}${caption('O que a marca oferece')}${grid([['Qualidade','Seleção de ingredientes, pesquisa e capacitação da equipe.'],['Inovação','Variedade de formatos e sabores para diferentes épocas do ano.'],['Logística','Entregas por frota própria e dois centros de distribuição.'],['Presença','A página comercial informa mais de 6.200 pontos de venda. O diretório público tem um recorte próprio.']].map(([t,d])=>`<div class="unit"><h3>${t}</h3><p>${d}</p></div>`).join(''),'four')}${caption('Estrutura de distribuição')}${units()}<p>O telefone exibido para Itapema em “Quero vender” é o da matriz. Os contatos acima seguem “Onde encontrar”.</p>${more('#/onde-encontrar','Consultar pontos de venda →','back')}`)+pdv()+area(form('formulario-seja-parceiro','/quero-vender'))
}
function contact(){return area(`${title('Fale com a Diêlo','Canais de atendimento publicados no site da marca.','Contato')}${grid([['Matriz','49 3631-7900','tel:+554936317900'],['Atendimento','0800 644 2891','tel:08006442891'],['E-mail','sac@dielo.com.br','mailto:sac@dielo.com.br']].map(([a,b,u])=>`<div class="unit"><small>${a}</small><h3>${more(u,b,'')}</h3></div>`).join(''))}${more('https://wa.me/554936317900','WhatsApp ↗')} ${form('contato.form-contato','/contato')}${network()}${form('newsletter','/blog')}`)+pdv()+sales()}
function jobs(){return area(`${title('Trabalhe conosco','O site apresenta vagas por estado e um formulário para enviar currículo. A lista pública retornou vazia na data do levantamento. Confirme a disponibilidade diretamente com a empresa.','Carreiras')}${more(D.base+'/trabalhe-conosco','Consultar vagas atuais ↗')}${form('trabalhe-conosco.curriculo','/trabalhe-conosco')}${more('#/politica-de-privacidade','Ver privacidade →','back')}`)}
function privacy(){return area(`<article class="story">${title('Política de privacidade','Resumo de leitura da política da Diêlo. A versão oficial é a referência para os termos completos.','Documento institucional')}${caption('Dados fornecidos','A empresa menciona dados de identificação, CPF ou CNPJ, endereço, telefone, e-mail e acesso. O texto relaciona o uso dessas informações ao cadastro e ao atendimento e explica a solicitação de exclusão.')}${caption('Dados de navegação','O documento aborda coleta automática, cookies próprios e de terceiros, análise de tráfego e personalização. Também reúne orientações de configuração para Chrome, Firefox, Safari e Edge.')}${caption('Canais','O documento indica sac@dielo.com.br, 0800 644 2891 e o endereço da matriz em São Miguel do Oeste para dúvidas e solicitações.')}${more(D.base+'/politica-de-privacidade','Consultar texto oficial ↗')}</article>`)}
function siteMap(){
 return area(`${title('Mapa do site','Cada linha mostra a rota, os blocos na ordem de leitura e os atalhos para consulta. O conteúdo institucional e os artigos estão sintetizados.','60 páginas consultadas')}<div class="links">${[['produtos.csv','Produtos'],['sabores-5l.csv','Sabores 5 L'],['blog.csv','Blog'],['cidades.csv','Cidades'],['navegacao.csv','Links'],['midias.csv','Mídias'],['paginas.json','Páginas'],['formularios.json','Formulários']].map(([f,n])=>`<a href="dados/${f}" class="back" download>${n} ↓</a>`).join('')}</div>${D.rotas.map((o,i)=>`<details class="fields"><summary>${(i+1).toString().padStart(2,'0')} · ${esc(names[o.caminho]||P.find(b=>b.fonte===o.fonte)?.titulo||o.titulo||o.caminho)}</summary><div class="links">${more('#'+o.caminho,'Abrir no acervo','back')}${more(o.fonte,'Original ↗','back')}</div><ol>${o.blocos.map(b=>`<li><b>${esc(b.id)}</b> ${esc(b.titulos.slice(0,3).join(' · '))} ${b.imagens.length?' · '+b.imagens.length+' imagens':''}</li>`).join('')}</ol></details>`).join('')}`)
}
function studio(slug){
 const l=L.find(o=>o.slug===slug)||L[0], idea=IDEIAS[l.slug],item=l.itens[0]
 return area(`${title('Do freezer à primeira mordida','Escolha uma linha e mova o cursor ou arraste a barra para testar a profundidade. O ensaio usa as fotos em camadas. O modelo 3D de cada produto ainda precisa ser produzido.','Direção de arte · estudo de paralaxe')}<div class="split studio"><div id="stage" style="--cor:${item.cor}">${layered([item.foto,...item.particulas],item.nome)}</div><div><label for="choose">Linha</label><select id="choose">${L.map(x=>`<option value="${x.slug}" ${x===l?'selected':''}>${esc(x.nome)}</option>`).join('')}</select><h2>${esc(idea[0])}</h2><p>${esc(idea[1])}</p><h3>O que modelar</h3><p>${esc(idea[2])}</p><label for="depth">Deslocamento</label><input type="range" min="-100" max="100" id="depth" value="0">${more('#/produtos/'+l.slug,'Ver referências →','back')}</div></div><aside>${caption('Próxima cena','Depois do corte do produto, a câmera recua até a prateleira. O reflexo da porta do freezer revela a opção de encontrar uma loja. Para o varejista, a mesma porta abre a seção de revenda.')}${more('#/onde-encontrar','Ver localizador →','back')}</aside>`)
}
function render(){
 if(modal.open)modal.close()
 find('#nav').classList.remove('open');menu.setAttribute('aria-expanded','false')
 let p=location.hash.slice(1)||'/'
 if(p==='/sobre'){location.replace('sobre.html');return}
 if(p==='/'){location.replace('home.html');return}
 let l=L.find(o=>'/produtos/'+o.slug===p), b=P.find(o=>'/blog/'+o.slug===p),path=D.rotas.find(o=>o.caminho===p)
 find('#source').href=path?.fonte||D.base
 let view={'/':home,'/sobre':about,'/produtos':catalog,'/onde-encontrar':locationPage,'/blog':blog,'/blog?page=2':blog,'/blog?page=3':blog,'/contato':contact,'/trabalhe-conosco':jobs,'/quero-vender':sell,'/politica-de-privacidade':privacy,'/mapa':siteMap}[p]
 app.innerHTML=l?line(l):b?article(b):p.startsWith('/estudio')?studio(p.split('/')[2]):view?view(p):area(`${back()}<h1>Página não encontrada</h1>`)
 document.title=(names[p]||app.querySelector('h1')?.textContent||'Acervo')+' · Diêlo'
 for(let a of document.querySelectorAll('nav a'))a.classList.toggle('active',p.startsWith(a.hash.slice(1)))
 if(find('#query'))find('#query').oninput=ev=>{
  let q=norm(ev.target.value).replace(/\s/g,''),matches=listing.filter(i=>norm(i.nome+' '+i.linha+' '+(i.sabores||[]).join(' ')).replace(/\s/g,'').includes(q))
  find('#count').textContent=q?matches.length+' resultados':''
  find('#results').innerHTML=q?products(matches):cards()
 }
 if(find('#finder'))filterStores()
 if(find('#stage')){
  find('#choose').onchange=e=>location.hash='/estudio/'+e.target.value
  find('#depth').oninput=e=>find('#stage').style.setProperty('--dx',e.target.value/100)
 }
 window.scrollTo(0,0)
}
app.onclick=e=>{
 const a=e.target.closest('[data-item]')
 if(a)openItem(...a.dataset.item.split(',').map(Number))
}
app.onpointermove=e=>{
 if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let el=e.target.closest('.card,#stage')
 if(!el)return
 let r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1
 el.style.setProperty('--dx',x);el.style.setProperty('--dy',y)
 if(el.id==='stage')find('#depth').value=x*100
}
app.onpointerout=e=>{
 const el=e.target.closest('.card')
 if(el&&!el.contains(e.relatedTarget)){el.style.removeProperty('--dx');el.style.removeProperty('--dy')}
}
window.addEventListener('hashchange',render)
render()

'use strict';
/* cartão recolhível da tela inicial: em cima o armazenamento, embaixo o backup. Importar fica sempre disponível (inclusive na tela vazia, para quem está restaurando) */
function cartaoArmazenamento(todos){
 const n=todos.length;livrosInfo={n,aprox:todos.reduce((a,l)=>a+(l.chars||(Array.isArray(l.frases)?soma(l.frases):0))+(l.capa?.length||0),0)};
 const det=el('div','',0,'cartaoV'),sm=el('summary'),st=el('div'),sv=ico('chev');
 sv.className='sv';det.open=!!estante.abertoB;det.classList.toggle('aberto',det.open);sm.onclick=()=>{det.open=!det.open;det.classList.toggle('aberto',det.open);estante.abertoB=det.open;if(det.open)atualizarArmazenamento()};
 const rs_=el('div','',0,'rsum'),pm_=el('div','',0,'stack');pm_.id='armStackMin';rs_.append(el('b','Armazenamento e backup'),Object.assign(el('span','',0,'sub'),{id:'armResumo'}));st.append(rs_,pm_);sm.append(ico('disk'),st,sv);
 const corpo=el('div','',0,'corpo'),z=el('div','',0,'armz');z.id='armBox';
 /* 1. espaço usado: número grande, barra por categoria e lista com ícones */
 const uso=el('div'),topo=el('div','',0,'uso-t'),grande=el('b','—'),de=el('span','',0,'sub'),pilha=el('div','',0,'stack'),leg=el('ul','',0,'leg');
 grande.id='armUsado';de.id='armDe';pilha.id='armStack';leg.id='armLeg';topo.append(grande,de);uso.append(topo,pilha,leg);
 /* 2. proteção dos dados */
 const pt=el('div','',0,'tile');pt.id='armProt';pt.hidden=true;pt._ic=el('i');pt._t=el('b');pt._m=el('p','',0,'sub');
 const pedir_=el('button','Proteger meus dados',async()=>{pedir_.disabled=true;let ok=false;try{ok=await navigator.storage.persist()}catch{}pedir_.disabled=false;protRecusada=!ok;await atualizarArmazenamento()},'sec sm');pedir_.id='armPedir';pedir_.hidden=true;
 pt.append(pt._ic,pt._t,pt._m,pedir_);
 z.append(uso,pt);
 if(/iphone|ipad|ipod/i.test(navigator.userAgent)&&!matchMedia('(display-mode: standalone)').matches)z.append(el('p','No iPhone, instale o app na Tela de Início. Assim o sistema não apaga seus livros após alguns dias sem uso.',0,'sub'));
 /* 3. backup */
 const bk=el('div','',0,'tile bkp'),ub=el('p',textoUltimo(),0,'sub');ub.id='ubk';
 const ac=el('div','',0,n?'acoes':'acoes um'),ex=el('button','',()=>exportar(ex),'pri'),im=el('button','',()=>$('arqBkp').click(),'sec');
 ex.append(ico('up'),'Exportar');im.append(ico('file'),'Importar');if(n)ac.append(ex);ac.append(im);
 const nota=el('p',n?'O arquivo guarda seus livros, posição, marcações, notas e lixeira. Salve em um lugar seguro: ele é a sua proteção se o navegador limpar os dados. As vozes e os áudios offline não entram: baixe de novo se precisar.':'Já tem um backup? Importe o arquivo para recuperar seus livros.',0,'sub nota');
 bk.append(ico('file'),el('b','Backup'),ub,ac,nota);z.append(bk);
 corpo.append(z);det.append(sm,corpo);setTimeout(atualizarArmazenamento);return det;
}

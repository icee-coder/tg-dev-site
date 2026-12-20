const works=[
 {id:'paris',title:'Парижская улица в дождливый день',artist:'Гюстав Кайботт',year:1877,style:'impressionism',image:'paris.jpg',text:'Зонты, мокрая мостовая и новые парижские улицы складываются в строгую перспективу. Обратите внимание на фигуру у правого края и отражения на камнях.'},
 {id:'sunday',title:'Воскресный день на острове Гранд-Жатт',artist:'Жорж Сёра',year:1884,style:'post',image:'sunday.jpg',text:'Сёра выстраивает сцену отдыха у реки из множества цветовых точек. Отойдите мысленно от поверхности и сравните отдельные мазки с цельным впечатлением.'},
 {id:'bedroom',title:'Спальня в Арле',artist:'Винсент ван Гог',year:1889,style:'post',image:'bedroom.jpg',text:'Комната художника показана через выразительные контуры и контрастные плоскости цвета. Наклонённая перспектива придаёт знакомой мебели особую живость.'},
 {id:'lilies',title:'Кувшинки',artist:'Клод Моне',year:1906,style:'impressionism',image:'lilies.jpg',text:'Поверхность пруда становится пространством отражений. Найдите границу между цветами и отражённым небом и проследите, как она исчезает в мазках.'}
];
let featured=0, saved=readList('demo-museum-saved').filter(id=>works.some(w=>w.id===id));
const findWork=id=>works.find(w=>w.id===id);
function renderFeature(){
 const w=works[featured]; $('#featureImg').src=w.image; $('#featureImg').alt=w.title+' — '+w.artist;
 $('.featureText h1').textContent=w.title; $('#featureCredit').textContent=w.artist+' · '+w.year;
 $('#featureIndex').textContent=(featured+1)+' / '+works.length; $('#featureOpen').dataset.work=w.id;
}
function renderWorks(){
 const q=$('#artSearch').value.toLowerCase().trim(), f=$('#artFilter').value;
 const list=works.filter(w=>(w.title+' '+w.artist).toLowerCase().includes(q)&&(f==='all'||w.style===f));
 if($('#artSort').value==='year') list.sort((a,b)=>a.year-b.year);
 if($('#artSort').value==='title') list.sort((a,b)=>a.title.localeCompare(b.title,'ru'));
 $('#artCount').textContent='Работ: '+list.length;
 $('#artGrid').innerHTML=list.map(w=>`<article class="artCard"><button class="artPhoto" data-work="${w.id}"><img src="${w.image}" alt="${w.title}"></button><p class="kicker">${w.artist} · ${w.year}</p><h3>${w.title}</h3><div class="cardActions"><button data-work="${w.id}">Подробнее</button><button data-save="${w.id}">${saved.includes(w.id)?'Убрать ♥':'Сохранить ♡'}</button></div></article>`).join('')||'<p>Работ не найдено. Измените запрос.</p>';
 $('#savedCount').textContent=saved.length;
}
function openWork(id){
 const w=findWork(id);
 $('#artDetail').innerHTML=`<div class="artZoom"><img class="detailArt" src="${w.image}" alt="${w.title}"></div><p class="kicker">${w.artist} · ${w.year}</p><h2>${w.title}</h2><p>${w.text}</p><div class="cardActions"><button data-zoom>Увеличить изображение</button><button data-save="${id}">${saved.includes(id)?'Убрать из избранного':'Сохранить в избранное'}</button><a href="https://www.artic.edu/collection" target="_blank" rel="noopener">Каталог музея ↗</a></div>`;
 $('#artDialog').showModal();
}
function savedList(){
 $('#savedList').innerHTML=saved.map(id=>{const w=findWork(id);return `<div class="cartLine"><button data-work="${id}">${w.title}</button><button data-save="${id}">Убрать</button></div>`}).join('')||'<p>Вы пока не сохранили ни одной работы.</p>';
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button'); if(!b)return;
 if(b.hasAttribute('data-zoom')){const zoom=$('.artZoom').classList.toggle('zoomed');b.textContent=zoom?'Уменьшить изображение':'Увеличить изображение';}
 if(b.dataset.work){if($('#savedDialog').open)$('#savedDialog').close();openWork(b.dataset.work);}
 if(b.dataset.save){
   const id=b.dataset.save; saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];
   saveList('demo-museum-saved',saved); renderWorks(); savedList();
   if($('#artDialog').open) b.textContent=saved.includes(id)?'Убрать из избранного':'Сохранить в избранное';
 }
 if(b.dataset.route){
   const ids=b.dataset.route==='light'?['paris','lilies']:['bedroom','sunday','lilies'];
   $('#routeResult').innerHTML=`<h3>Остановки маршрута</h3><ol>${ids.map(id=>`<li><button data-work="${id}">${findWork(id).title}</button></li>`).join('')}</ol>`;
 }
});
$('#featurePrev').onclick=()=>{featured=(featured+works.length-1)%works.length;renderFeature()};
$('#featureNext').onclick=()=>{featured=(featured+1)%works.length;renderFeature()};
$('#openSaved').onclick=()=>{savedList();$('#savedDialog').showModal()};
['artSearch','artFilter','artSort'].forEach(id=>$('#'+id).addEventListener('input',renderWorks));
renderFeature();renderWorks();

const rooms=[
 {id:'mirror',name:'Mirrorcube',capacity:2,price:6900,image:'mirror.jpg',detail:'mirror-detail.jpg',architect:'Tham & Videgård',bath:'Душ в соседнем здании',text:'Зеркальный фасад отражает сосны. Домик для двоих с двуспальной кроватью и балконом.',url:'mirrorcube'},
 {id:'cabin',name:'The Cabin',capacity:2,price:7200,image:'cabin.jpg',detail:'cabin.jpg',architect:'Cyrén & Cyrén',bath:'Душ в соседнем здании',text:'Деревянный домик на склоне с видом на долину. К входу ведёт горизонтальный мостик.',url:'the-cabin'},
 {id:'ufo',name:'UFO',capacity:5,price:6100,image:'ufo.jpg',detail:'ufo.jpg',architect:'Bertil Harström',bath:'Душ в соседнем здании',text:'Округлый домик с маленькими окнами. Вход по лестнице, внутри двуспальная и три короткие односпальные кровати.',url:'ufo'}
];
const activities={
 summer:[['Лесная прогулка','Исследуйте тропы вокруг отеля и виды на долину реки.'],['Каякинг','Посмотрите варианты прогулок по воде в летний сезон.'],['Дегустация','Уточните у отеля сезонное меню ресторана.']],
 winter:[['Северное сияние','Наблюдение зависит от облачности и солнечной активности.'],['Зимний лес','Уточните доступные прогулки по снегу и условия маршрута.'],['Снегоходы','Проверьте расписание экскурсий и требования к участникам.']],
 autumn:[['Тихий лес','Выбирайте короткие маршруты с учётом погоды и светового дня.'],['Архитектура','Исследуйте особенности домиков разных архитекторов.'],['Ресторан','Запросите у отеля актуальное меню и возможность посещения.']]
};
const room=id=>rooms.find(r=>r.id===id);
const sek=n=>new Intl.NumberFormat('ru-RU').format(n)+' SEK';
function renderRooms(){
 const guests=Number($('#guestFilter').value), list=rooms.filter(r=>r.capacity>=guests);
 if($('#roomSort').value==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
 $('#roomCount').textContent='Вариантов: '+list.length;
 $('#roomGrid').innerHTML=list.map(r=>`<article class="roomCard"><button class="roomPhoto" data-room="${r.id}"><img src="${r.image}" alt="${r.name}"></button><div class="roomBody"><p class="kicker">До ${r.capacity} гостей</p><h3>${r.name}</h3><p>${r.text}</p><p class="muted">${r.bath}</p><div class="cardActions"><button data-room="${r.id}">Подробнее</button><button class="book" data-plan="${r.id}">В план</button></div></div></article>`).join('');
}
function openRoom(id){
 const r=room(id);
 $('#roomDetail').innerHTML=`<img class="detailArt" src="${r.detail}" alt="${r.name}"><p class="kicker">${r.architect}</p><h2>${r.name}</h2><p>${r.text}</p><p>До ${r.capacity} гостей · ${r.bath}</p><div class="cardActions"><button class="book" data-plan="${id}">Добавить в план</button><a href="https://treehotel.se/treerooms/${r.url}/" target="_blank" rel="noopener">Официальное описание ↗</a></div>`;
 $('#roomDialog').showModal();
}
function season(name){
 $$('.seasonBtns button').forEach(b=>b.classList.toggle('active',b.dataset.season===name));
 $('#activityGrid').innerHTML=activities[name].map(([title,text])=>`<article><h3>${title}</h3><p>${text}</p></article>`).join('');
}
function plan(id){
 if($('#roomDialog').open)$('#roomDialog').close();
 $('#roomSelect').value=id; $('#booking').scrollIntoView({behavior:'smooth'});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.room)openRoom(b.dataset.room);
 if(b.dataset.plan)plan(b.dataset.plan);
 if(b.dataset.season)season(b.dataset.season);
});
$('#roomSelect').innerHTML=rooms.map(r=>`<option value="${r.id}">${r.name}</option>`).join('');
const today=new Date(); const localDate=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
$('#arrival').min=localDate;
$('#planForm').onsubmit=e=>{
 e.preventDefault(); const r=room($('#roomSelect').value), nights=Number($('#nights').value), guests=Number($('#guests').value);
 if(guests>r.capacity){$('#planResult').textContent='Этот номер рассчитан максимум на '+r.capacity+' гостей. Выберите другой номер.';return;}
 const value={room:r.id,date:$('#arrival').value,nights,guests}; saveList('demo-hotel-plan',[value]);
 $('#planResult').textContent=`План сохранён на этом устройстве. ${r.name}, заезд ${value.date}, ${nights} ноч., гостей: ${guests}. Наличие и стоимость уточняйте у отеля.`;
};
const old=readList('demo-hotel-plan')[0];
if(old&&room(old.room)&&old.date>=localDate){$('#roomSelect').value=old.room;$('#arrival').value=old.date;$('#nights').value=old.nights;$('#guests').value=old.guests;}
['guestFilter','roomSort'].forEach(id=>$('#'+id).addEventListener('input',renderRooms));
renderRooms();season('summer');

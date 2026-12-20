const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
all('[data-color]').forEach(b=>b.onclick=()=>{all('[data-color]').forEach(x=>x.classList.toggle('selected',x===b));$('#grinder').src=b.dataset.color+'.svg'});
let basket=[];all('.add').forEach(b=>b.onclick=()=>{basket.push(b.dataset.item);$('#count').textContent=basket.length;b.textContent='Добавлено ✓'});
if($('#cartButton')){$('#cartButton').onclick=()=>{$('#cartItems').textContent=basket.length?basket.join(', '):'Подбор пока пуст.';$('#cart').showModal()};$('#closeCart').onclick=()=>$('#cart').close()}
all('[data-brew]').forEach(b=>b.onclick=()=>$('#brewResult').textContent=b.dataset.brew);
all('[data-filter]').forEach(b=>b.onclick=()=>{all('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));all('[data-kind]').forEach(x=>x.hidden=b.dataset.filter!=='all'&&x.dataset.kind!==b.dataset.filter)});
all('[data-work]').forEach(b=>b.onclick=()=>{let [t,d,i]=b.dataset.work.split('|');$('#workTitle').textContent=t;$('#workText').textContent=d;$('#workImg').src=i;$('#workDialog').showModal()});
if($('#closeWork'))$('#closeWork').onclick=()=>$('#workDialog').close();
const rooms=[['Mirrorcube','Зеркальный домик для двоих. Архитекторы Tham & Videgård.','mirror.svg'],['Bird’s Nest','Домик в форме гнезда для семьи. Дизайн Бертиля Харстрёма.','nest.svg'],['Biosphere','Номер с фасадом из птичьих домиков. Архитектурная группа BIG.','biosphere.svg']];let ri=0;
function showRoom(){let [n,d,i]=rooms[ri];$('#roomName').textContent=n;$('#roomDesc').textContent=d;$('#roomImg').src=i;$('#roomIndex').textContent=(ri+1)+' / 3';$('#roomSelect').value=n}
if($('#nextRoom')){$('#nextRoom').onclick=()=>{ri=(ri+1)%3;showRoom()};$('#prevRoom').onclick=()=>{ri=(ri+2)%3;showRoom()};$('#arrival').min=new Date().toISOString().slice(0,10);$('#planForm').onsubmit=e=>{e.preventDefault();$('#planResult').textContent='План: '+$('#roomSelect').value+', заезд '+$('#arrival').value+'. Для бронирования перейдите на официальный сайт.'}};
all('[data-season]').forEach(b=>b.onclick=()=>{all('[data-season]').forEach(x=>x.classList.toggle('active',x===b));$('#seasonText').textContent=b.dataset.season==='summer'?'Летом здесь можно отправиться на прогулку по лесу или выбраться на каяке.':'Зимой доступны прогулки по снегу и поездки за северным сиянием при подходящей погоде.'});

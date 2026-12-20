const products = [
  {id:'c3', name:'Chestnut C3', price:79, image:'timemore-chestnut-c3-jet-black.jpg', tags:['filter','espresso','travel'], spec:'Стальные жернова 38 мм', body:'Компактная ручная кофемолка с металлическим корпусом и регулировкой помола. Подходит для повседневных рецептов.'},
  {id:'c3s', name:'Chestnut C3s', price:89, image:'timemore-chestnut-c3s-jet-black.jpg', tags:['filter','espresso','travel'], spec:'Металлические компоненты', body:'Версия серии C3 с металлическими деталями механизма. Складные варианты рукоятки удобно брать в поездку.'},
  {id:'s3', name:'Chestnut S3', price:159, image:'timemore-manual-coffee-grinder-chestnut-s3.jpg', tags:['filter','espresso'], spec:'Жернова S2C890', body:'Модель с точной цифровой регулировкой помола. Позволяет менять настройку небольшими шагами.'},
  {id:'nano', name:'Chestnut NANO 3', price:129, image:'timemore-manual-coffee-grinder-chestnut-nano-3-black.jpg', tags:['filter','travel'], spec:'Компактный формат', body:'Портативная ручная кофемолка для небольших порций. Удобный вариант для поездок и рабочего стола.'}
];
let cart = readList('demo-coffee-cart').filter(id => products.some(p => p.id === id));
let compared = [];
const product = id => products.find(p => p.id === id);
function renderProducts() {
  const query = $('#productSearch').value.toLowerCase().trim(), filter = $('#brewFilter').value;
  const list = products.filter(p => p.name.toLowerCase().includes(query) && (filter === 'all' || p.tags.includes(filter)));
  if ($('#sortProducts').value !== 'default') list.sort((a,b) => (a.price-b.price)*($('#sortProducts').value === 'low' ? 1 : -1));
  $('#productCount').textContent = 'Моделей: ' + list.length;
  $('#productGrid').innerHTML = list.map(p => `<article class="productCard"><button class="productPhoto" data-detail="${p.id}" aria-label="Подробнее о ${p.name}"><img src="${p.image}" alt="${p.name}"></button><div class="cardBody"><p class="kicker">${p.spec}</p><h3>${p.name}</h3><p>${p.body}</p><strong class="price">${money(p.price)}</strong><div class="cardActions"><button class="primary" data-add="${p.id}">В корзину</button><button data-compare="${p.id}">${compared.includes(p.id) ? 'Убрать из сравнения' : 'Сравнить'}</button></div></div></article>`).join('') || '<p>По вашему запросу моделей нет. Измените фильтр.</p>';
}
function detail(id) {
  const p = product(id);
  $('#productDetail').innerHTML = `<div class="detailLayout"><img src="${p.image}" alt="${p.name}"><div><p class="kicker">${p.spec}</p><h2>${p.name}</h2><p>${p.body}</p><p class="price">${money(p.price)}</p><button class="primary" data-add="${id}">В корзину</button></div></div>`;
  $('#productDialog').showModal();
}
function updateCart() {
  saveList('demo-coffee-cart', cart); $('#cartCount').textContent = cart.length;
  const ids = [...new Set(cart)];
  $('#cartLines').innerHTML = ids.map(id => {const p=product(id), n=cart.filter(x=>x===id).length; return `<div class="cartLine"><span>${p.name}<small>${money(p.price)} × ${n}</small></span><div><button data-minus="${id}" aria-label="Уменьшить количество">−</button><b>${n}</b><button data-add="${id}" aria-label="Увеличить количество">+</button></div></div>`}).join('') || '<p>Корзина пуста.</p>';
  $('#cartTotal').textContent = 'Итого ' + money(cart.reduce((sum,id)=>sum+product(id).price,0));
  $('#checkout').disabled = !cart.length;
}
function renderCompare() {
  $('#compareTable').innerHTML = compared.length ? `<div class="compareGrid">${compared.map(id=>{const p=product(id);return `<article><img src="${p.image}" alt=""><h3>${p.name}</h3><p>${p.spec}</p><p>${money(p.price)}</p><button data-compare="${id}">Убрать</button></article>`}).join('')}</div>` : '<p>Пока ничего не выбрано. Нажмите «Сравнить» на карточке модели.</p>';
}
document.addEventListener('click', e => {
  const b=e.target.closest('button'); if (!b) return;
  if (b.dataset.detail) detail(b.dataset.detail);
  if (b.dataset.add) {cart.push(b.dataset.add); updateCart(); $('#checkoutResult').textContent=''; b.textContent='Добавлено ✓';}
  if (b.dataset.minus) {cart.splice(cart.indexOf(b.dataset.minus),1); updateCart();}
  if (b.dataset.compare) {
    const id=b.dataset.compare;
    if(compared.includes(id)) compared=compared.filter(x=>x!==id);
    else if(compared.length<3) compared.push(id);
    else {$('#compareTable').innerHTML='<p>Можно сравнить до трёх моделей. Уберите одну из выбранных.</p>'+$('#compareTable').innerHTML; return;}
    renderProducts(); renderCompare();
  }
});
$('#openCart').onclick=()=>$('#cartDialog').showModal();
$('#checkout').onclick=()=>{$('#checkoutResult').textContent='Демозаказ сформирован. Оплата и отправка не выполняются.'};
['productSearch','brewFilter','sortProducts'].forEach(id=>$('#'+id).addEventListener('input',renderProducts));
function recipe() {
  const water=Number($('#water').value), ratio=Number($('#recipeMethod').value);
  $('#recipeResult').textContent=(water/ratio).toFixed(1)+' г кофе · '+water+' мл воды';
  $('#recipeTip').textContent=ratio===16?'Начните со среднего помола и подстройте по вкусу.':ratio===15?'Для френч-пресса попробуйте крупный помол.':'Для аэропресса начните со среднего помола.';
}
$('#water').oninput=recipe; $('#recipeMethod').onchange=recipe;
$$('[data-ratio]').forEach(b=>b.onclick=()=>{
 $('#recipeMethod').value=b.dataset.ratio; $('#water').value=b.dataset.water;
 recipe(); $('#brew').scrollIntoView({behavior:'smooth'});
});
renderProducts(); renderCompare(); updateCart(); recipe();

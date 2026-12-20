"""Original illustrations for the three portfolio concepts."""
from pathlib import Path
import random, math
root=Path(__file__).parent
def put(name,s):
    p=root/name
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s,encoding="utf-8")
def svg(w,h,body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>'
def grinder(color,light,dark):
    ribs=''.join(f'<path d="M{x} 117 Q{x-5} 262 {x} 392" stroke="{light}" opacity=".28" stroke-width="2"/>' for x in range(175,325,6))
    return svg(500,530,f'''<defs>
    <linearGradient id="metal"><stop stop-color="{dark}"/><stop offset=".16" stop-color="{color}"/><stop offset=".36" stop-color="{light}"/><stop offset=".56" stop-color="{color}"/><stop offset=".88" stop-color="{dark}"/><stop offset="1" stop-color="{color}"/></linearGradient>
    <linearGradient id="lid" x2=".8" y2="1"><stop stop-color="{light}"/><stop offset=".5" stop-color="{color}"/><stop offset="1" stop-color="{dark}"/></linearGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="13"/></filter>
    </defs><ellipse cx="250" cy="483" rx="118" ry="18" fill="#261b15" opacity=".3" filter="url(#blur)"/>
    <g transform="rotate(-13 250 270)"><path d="M248 87 L243 52 Q241 45 250 43 L407 22 Q420 23 424 33 L430 47 413 52 407 39 262 59 264 86Z" fill="url(#metal)" stroke="{dark}" stroke-width="2"/>
    <rect x="409" y="35" width="38" height="48" rx="13" fill="#362820"/><ellipse cx="428" cy="36" rx="18" ry="6" fill="#635047"/>
    <path d="M164 104 Q250 79 336 104 L332 409 Q250 436 168 409Z" fill="url(#metal)" stroke="{dark}" stroke-width="2"/>
    {ribs}<ellipse cx="250" cy="104" rx="86" ry="22" fill="url(#lid)" stroke="{dark}" stroke-width="2"/>
    <ellipse cx="250" cy="103" rx="57" ry="13" fill="{dark}"/><ellipse cx="250" cy="99" rx="26" ry="8" fill="url(#metal)"/>
    <path d="M168 339 Q250 357 332 339 L332 409 Q250 434 168 409Z" fill="url(#metal)"/>
    <path d="M168 339 Q250 357 332 339 M168 409 Q250 433 332 409" fill="none" stroke="{dark}" stroke-width="3"/>
    <text x="250" y="385" text-anchor="middle" fill="{light}" font-family="Arial" font-weight="bold" font-size="13" letter-spacing="3">TIMEMORE</text>
    </g>''')
for n,c,l,d in [('black','#333839','#777d7c','#111619'),('silver','#adb3b2','#e1e4df','#606969'),('bronze','#925c40','#d49b6a','#4d2d23')]:
    put('coffee/'+n+'.svg',grinder(c,l,d))

random.seed(14)
# A woodblock-inspired landscape with repeated curling wave contours.
body='<rect width="1000" height="650" fill="#e9ddbd"/><circle cx="734" cy="195" r="67" fill="#c35a43"/><path d="M375 470 L536 285 610 355 674 298 854 468Z" fill="#657c82"/><path d="M486 342 L536 285 610 355 562 337 542 350 519 328Z" fill="#f3e8cd"/>'
body+='<path d="M0 315 Q100 132 245 214 Q343 260 296 353 Q407 302 495 407 Q660 513 1000 432 L1000 650 H0Z" fill="#163b59"/>'
for i in range(33):
    y=340+i*10
    body+=f'<path d="M-25 {y} Q55 {y-195} 178 {y-149} Q270 {y-114} 234 {y-46} Q212 {y-12} 184 {y-38} Q258 {y-20} 350 {y+30} Q620 {y+100} 1030 {y+12}" fill="none" stroke="{["#5b8394","#a0b2aa","#e9ddbd"][i%3]}" stroke-width="{2 if i%3 else 4}" opacity=".85"/>'
for i in range(85):
    x=random.randrange(10,340); y=190+int((x-140)**2/650)+random.randrange(-12,23)
    body+=f'<path d="M{x} {y} q-9 -12 1 -18 q8 6 2 14" fill="none" stroke="#f4ead1" stroke-width="3"/>'
put('museum/wave.svg',svg(1000,650,body))
for name,base,tones in [('garden','#b3ac66',['#e8c969','#68836a','#405f59','#e6a14e']),('night','#24334a',['#dd9b50','#3b5565','#b55e3c','#ecd091']),('flowers','#8b9b93',['#e7d0ac','#d77857','#456b61','#e5b34f'])]:
    b=f'<rect width="800" height="550" fill="{base}"/>'
    for i in range(450):
        x=random.randrange(820); y=random.randrange(570); w=random.randrange(6,42); h=random.randrange(3,14)
        b+=f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" transform="rotate({random.randrange(-35,36)} {x} {y})" fill="{random.choice(tones)}" opacity=".75"/>'
    put('museum/'+name+'.svg',svg(800,550,b))

def forest(mode):
    random.seed(40+mode)
    sky=[('#829a98','#d6d4ad'),('#7b939b','#c4c6ab'),('#334e60','#93a4a3')][mode]
    b=f'<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="{sky[0]}"/><stop offset="1" stop-color="{sky[1]}"/></linearGradient></defs><rect width="1200" height="700" fill="url(#s)"/>'
    for layer in range(4):
        col=['#708783','#506e67','#36564c','#213d34'][layer]
        for i in range(75):
            x=random.randrange(-30,1230); base=430+layer*65+random.randrange(-25,25); h=random.randrange(65,150)+layer*27; w=h*.22
            pts=[f'{x},{base-h}']
            for j in range(1,8):
                yy=base-h+h*j/8
                pts.extend([f'{x+w*j/8},{yy+8}',f'{x+w*j/15},{yy+12}'])
            pts.extend([f'{x+2},{base}',f'{x-2},{base}'])
            for j in range(7,0,-1):
                yy=base-h+h*j/8
                pts.extend([f'{x-w*j/15},{yy+12}',f'{x-w*j/8},{yy+8}'])
            b+=f'<polygon points="{" ".join(pts)}" fill="{col}" opacity=".9"/>'
    # Elevated architectural room, with reflective glass and warm interior.
    b+='''<path d="M674 388 L674 631 690 631 690 387" fill="#263c35"/>
    <path d="M518 314 L729 280 832 315 621 355Z" fill="#a8b7ae" stroke="#475f57" stroke-width="3"/>
    <path d="M518 314 L621 355 621 468 518 422Z" fill="#718f80" stroke="#415a50" stroke-width="3"/>
    <path d="M621 355 L832 315 832 421 621 468Z" fill="#9aa89a" stroke="#415a50" stroke-width="3"/>
    <path d="M644 360 L811 327 811 408 644 445Z" fill="#344b42"/>
    <path d="M651 368 L804 338 804 402 651 434Z" fill="#c38e55"/>
    <path d="M659 409 L794 382 794 401 659 429Z" fill="#e0b87d"/>
    <path d="M700 350 L700 425 M755 340 L755 414" stroke="#354d40" stroke-width="5"/>
    <path d="M525 338 L610 370 M525 356 L610 387 M525 374 L610 405 M525 392 L610 424" stroke="#b4bdb0" opacity=".45"/>
    <path d="M614 467 L835 421 835 431 615 478Z" fill="#3c5248"/>'''
    for i in range(25):
        x=random.randrange(1200); y=random.randrange(565,720)
        if 500<x<850: continue
        b+=f'<path d="M{x} {y} l-13 -36 18 18 13 -25 -6 43Z" fill="#203a31"/>'
    return svg(1200,700,b)
for i,n in enumerate(['mirror','biosphere','nest']): put('hotel/'+n+'.svg',forest(i))

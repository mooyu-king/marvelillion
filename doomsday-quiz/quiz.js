const $=s=>document.querySelector(s),origin='https://doomsdayquiz.games',box=$('#window'),game=$('#player'),start=$('#start'),closeButton=$('#close'),zoom=$('#zoom'),statusText=$('#status')
let iframe,timer,timeout
function stop(){clearInterval(timer);clearTimeout(timeout)}
function closeGame(){
 stop();iframe?.remove();iframe=null;start.hidden=false;closeButton.hidden=true;box.classList.remove('playing')
 statusText.textContent='';start.focus({preventScroll:true})
}
addEventListener('message',e=>{
 if(!iframe||e.source!==iframe.contentWindow||e.origin!==origin||e.data!=='game-ready')return
 stop();statusText.textContent='';iframe.dataset.ready='yes'
})
start.onclick=()=>{
 if(iframe)return
 iframe=document.createElement('iframe');iframe.title='Doomsday Quiz · Typed answers';iframe.src=origin+'/play/';iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allowFullscreen=true
 start.hidden=true;closeButton.hidden=false;box.classList.add('playing');box.append(iframe);statusText.textContent='Loading quiz…'
 game.scrollIntoView({block:'center',behavior:'instant'})
 timer=setInterval(()=>iframe?.contentWindow?.postMessage('check-game',origin),270)
 timeout=setTimeout(()=>{closeGame();statusText.textContent='Could not load the game. Check your connection.';start.querySelector('span').textContent='Try again'},18000)
}
closeButton.onclick=closeGame
function sync(){zoom.querySelector('span').textContent=document.fullscreenElement||game.classList.contains('wide')?'Exit full screen':'Full screen'}
zoom.onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(game.classList.contains('wide'))game.classList.remove('wide')
 else try{await game.requestFullscreen()}catch{game.classList.add('wide')}
 sync()
}
document.addEventListener('fullscreenchange',sync)
document.addEventListener('keydown',e=>{if(e.key==='Escape'){game.classList.remove('wide');sync();document.querySelector('header details')?.removeAttribute('open')}})
const clues=[
 ['Who plays Natasha Romanoff?','Black Widow','Scarlett Johansson',1,'“Plays” points to a performer. Black Widow is a codename.'],
 ['Which identity does Sam Wilson use before carrying the shield?','Falcon','Anthony Mackie',0,'The question asks for a hero identity. Anthony Mackie is the performer.'],
 ['What is the civilian name of the Winter Soldier in the Captain America films?','Sebastian Stan','Bucky Barnes',1,'The clue gives a title. Bucky Barnes is the person behind it.'],
 ['Who plays Carol Danvers?','Brie Larson','Captain Marvel',0,'A cast credit completes this sentence. Captain Marvel would answer a question about her title.']
]
let i=0,hits=0
const buttons=[...document.querySelectorAll('[data-pick]')],next=$('#advance'),answer=$('#answer')
function render(){
 $('#counter').textContent='Clue '+(i+1)+' of '+clues.length;$('#clue').textContent=clues[i][0]
 buttons.forEach((b,n)=>{b.disabled=false;b.querySelector('span').textContent=clues[i][1+n]})
 answer.textContent='';next.hidden=true
}
buttons.forEach((b,n)=>b.onclick=()=>{
 const ok=n===clues[i][3];if(ok)hits++
 buttons.forEach(x=>x.disabled=true);answer.textContent=(ok?'Correct. ':'Look again. ')+clues[i][4]+' Score '+hits+' / '+clues.length
 next.hidden=false;next.textContent=i===clues.length-1?'↻ Practice again':'Next clue →';next.focus({preventScroll:true})
})
next.onclick=()=>{i=(i+1)%clues.length;if(!i)hits=0;render();buttons[0].focus({preventScroll:true})}
render()

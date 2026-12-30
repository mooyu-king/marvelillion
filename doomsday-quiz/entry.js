(()=>{
if(self!==top||window.doomsdayLinks)return
window.doomsdayLinks=true
const route='/doomsday-quiz/',cover=route+'marvelillion-doomsday-cover.webp'
function add(zone,kind,index=0){
 if(!zone||zone.querySelector('a[href="'+route+'"]'))return
 const link=document.createElement('a')
 link.href=route;link.dataset.doom=kind
 if(kind==='card')link.innerHTML='<img width="384" height="216" loading="lazy" alt="" src="'+cover+'"><span><strong>Doomsday Quiz</strong><small>Decode seven cast and alias clues</small></span>'
 else if(kind==='news'){
 link.target='_blank';link.rel='noopener noreferrer';link.textContent='Doomsday Quiz · Play seven typed clues and try the alias drill ↗'
 if(index)link.tabIndex=-1
 }else if(zone.closest('.more-quiz'))link.innerHTML='<img src="/doomsday-quiz/marvelillion-doomsday-cover.webp" width="88" height="50" alt=""><span>Doomsday Quiz<small>Seven cast and alias clues</small></span>'
 else link.textContent='Doomsday Quiz'
 zone.prepend(link)
}
function refresh(){
 document.querySelectorAll('.more-quiz nav, header details nav, .rk-head details nav').forEach(nav=>{if(!nav.closest('.mobile-nav')&&nav.closest('details')?.querySelector('summary')?.textContent.toLowerCase().includes('play more'))add(nav,'menu')})
 document.querySelectorAll('.quiz-cards').forEach(el=>add(el,'card'))
 if(location.pathname==='/')document.querySelectorAll('.news-track>.news-group').forEach((el,i)=>add(el,'news',i))
}
let queued=false
function update(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}}
new MutationObserver(update).observe(document.body,{childList:true,subtree:true})
addEventListener('pageshow',update);update()
})()

(()=>{
 const dlg=document.createElement('dialog');
 dlg.id='paraFilm';
 dlg.setAttribute('aria-labelledby','filmTitle');
 dlg.innerHTML=`<style>
 .paraLaunch{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:#11684e!important;color:white!important;font-weight:700!important;font-size:15px!important;min-height:44px;padding:10px 18px!important;border:none;border-radius:30px;cursor:pointer;margin:4px 0 14px}
 #paraFilm{box-sizing:border-box;width:min(940px,96vw);max-width:96vw;max-height:94dvh;padding:clamp(10px,2vw,22px);border:none;background:white;color:#194839;border-radius:18px;margin:auto;overflow:auto}
 #paraFilm::backdrop{background:#062c27ac}
 #paraFilm .filmTop{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:10px}
 #paraFilm h2{font-size:clamp(16px,3vw,23px);margin:0}
 #paraFilm video{display:block;width:100%;aspect-ratio:16/9;max-height:62dvh;background:#e3f3ef;border-radius:10px}
 #paraFilm .cuts{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:12px 0}
 #paraFilm button{position:static;display:block;width:auto;min-height:44px;padding:7px 4px;border:1px solid #c6dfd5;background:#f0f8f4;color:#155542;border-radius:10px;font-size:15px;cursor:pointer;font-weight:700}
 #paraFilm .filmTop button{padding:7px 12px}
 #paraFilm button[aria-current=true]{background:#11684e;color:white}
 #paraFilm small{display:block;font-size:12px;font-weight:500}
 #paraFilm a{font-size:14px;color:#215f4a;text-decoration:underline}
 </style><div class="filmTop"><h2 id="filmTitle">ゾウリムシの生命活動</h2><button type="button">閉じる</button></div>
 <video controls muted playsinline preload="none" poster="media/paramecium.jpg" src="media/paramecium.mp4" aria-label="ゾウリムシの遊泳、排水、摂食、消化の模式アニメーション"></video>
 <div class="cuts" aria-label="場面を選ぶ">${['遊泳','排水','摂食','消化'].map((s,i)=>'<button type="button">'+s+'<small>0:'+String(i*9).padStart(2,'0')+'</small></button>').join('')}</div>
 <a href="media/paramecium.mp4">動画だけを開く（36秒）</a>`;
 document.body.append(dlg);
 const movie=dlg.querySelector('video'),cuts=[...dlg.querySelectorAll('.cuts button')];
 const update=()=>cuts.forEach((b,i)=>b.setAttribute('aria-current',String(Math.min(3,Math.floor(movie.currentTime/9))===i)));
 function play(){movie.play().catch(()=>{})}
 movie.ontimeupdate=update;update();
 cuts.forEach((b,i)=>b.onclick=()=>{movie.currentTime=i*9;play()});
 dlg.querySelector('button').onclick=()=>dlg.close();
 dlg.onclose=()=>{movie.pause();if(location.hash==='#para/0/movie')history.replaceState(null,'','#para/0')};
 function openFilm(){if(!dlg.open)dlg.showModal();play()}
 function mount(){
 const work=document.getElementById('work');
 const host=work?work.querySelector('.heading'):document.getElementById('heading');
 if(!host||document.querySelector('.paraLaunch')||(work&&!document.querySelector('[data-species="para"][aria-pressed="true"]')))return;
 const b=document.createElement('button');b.className='paraLaunch';b.textContent='▶ ゾウリムシの動画を見る（36秒）';b.onclick=openFilm;host.after(b)
 }
 const work=document.getElementById('work');
 if(work)new MutationObserver(mount).observe(work,{childList:true});
 mount();
 if(location.hash==='#para/0/movie')openFilm();
 window.addEventListener('hashchange',()=>{if(location.hash==='#para/0/movie')openFilm();else if(dlg.open)dlg.close()});
})();

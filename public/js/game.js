(()=>{
 const $=id=>document.getElementById(id);let hp=[1000,1000],turn=0,wind=0,finished=false;
 const toast=(msg)=>{const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2300)};
 function showPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('selected',b.dataset.page===id));window.scrollTo({top:0,behavior:'smooth'});}
 document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
 document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.go)));
 function update(){[1,2].forEach((n,i)=>{$(`hp${n}`).textContent=`${hp[i]} / 1000 HP`;$(`hp${n}bar`).style.width=`${hp[i]/10}%`});$('wind').textContent=wind>0?`+${wind}`:wind;$('fireBtn').disabled=finished;$('specialBtn').disabled=finished;}
 function reset(){hp=[1000,1000];turn=0;finished=false;wind=Math.floor(Math.random()*7)-3;$('battleMessage').textContent='Sua vez! Ajuste o ângulo e a força do disparo.';update()}
 function shoot(special){if(finished)return;const angle=+$('angle').value,power=+$('power').value;const raw=Math.round(power*(special?2.0:1.05)+Math.random()*25+Math.abs(wind)*2);const damage=Math.min(hp[1-turn],raw);hp[1-turn]-=damage;let msg=`Jogador ${turn+1} disparou a ${angle}° com força ${power}. Dano demonstrativo: ${damage}.`;if(hp[1-turn]<=0){finished=true;msg+=` Jogador ${turn+1} venceu!`;}else{turn=1-turn;wind=Math.floor(Math.random()*7)-3;msg+=` Vez do Jogador ${turn+1}.`;}$('battleMessage').textContent=msg;update();}
 $('angle').addEventListener('input',()=>$('angleOut').textContent=`${$('angle').value}°`);$('power').addEventListener('input',()=>$('powerOut').textContent=$('power').value);$('fireBtn').addEventListener('click',()=>shoot(false));$('specialBtn').addEventListener('click',()=>shoot(true));$('resetBtn').addEventListener('click',reset);
 const enter=()=>{showPage('battle');$('match').scrollIntoView({behavior:'smooth',block:'start'});reset();toast('Sala de treinamento aberta. Partida local de demonstração.');};$('quickMatch').addEventListener('click',enter);$('joinRoom').addEventListener('click',enter);$('joinSpecial').addEventListener('click',enter);
 $('profileBtn').addEventListener('click',()=>toast('Perfil demonstrativo: GuerreiroJL • Nv. 12'));
 document.querySelectorAll('.buy').forEach(b=>b.addEventListener('click',()=>toast('Loja demonstrativa: compras ainda não estão conectadas ao servidor.')));
 update();
})();

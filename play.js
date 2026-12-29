async function play(id){
  let s, shown=null, offset=0, busy=false;
  const clock=el("div","",{id:"clock"}), score=note(""), body=el("div","");
  show(clock,score,body,btn("Back",home));
  async function load(){
    s=await rpc("get_state",{g:id});offset=Date.parse(s.now)-Date.now();
    if(s.mode!=="normal"&&s.mode!=="practice")score.textContent=`You ${s.mine} (${s.wrong}/3 misses)`+((s.mode==="war"||s.mode==="rated_war")?`, ${s.opp_name||"opponent"} ${s.theirs}`:"");
    if(!s.starts){const w="wait"+s.joined;if(shown!==w){shown=w;const link=`${location.origin}/?c=${id}`;
      body.replaceChildren(note(s.joined?(s.host?`${s.opp_name} has joined.`:`Waiting for ${s.opp_name} to press Start.`):"Waiting for an opponent. Share this challenge link."),el("input","",{value:link,readOnly:true,ariaLabel:"Challenge link"}),btn("Copy link",()=>navigator.clipboard.writeText(link),"main"),...(s.joined&&s.host?[btn("Start",async()=>{await rpc("start_game",{g:id});await load()},"main")]:[]));}}
    else if(!s.question){clearInterval(loop);
      if(s.mode!=="normal"){const r=s.mine>s.theirs?"You won.":s.mine<s.theirs?"You lost.":"It’s a draw.";
        body.replaceChildren(el("h2",s.mode==="war"||s.mode==="rated_war"?(s.over?r:"You’re done. Waiting for your opponent."):`Run over: ${s.mine} solved`),note(s.mode==="rated_war"?"Rated result is applied once both players finish.":"Casual result · no rating change."));
        if((s.mode==="war"||s.mode==="rated_war")&&!s.over)loop=setInterval(load,1500)}
    }else if(Date.parse(s.starts)<=Date.now()+offset&&shown!==s.n){shown=s.n;
      body.replaceChildren(note(`${s.kind==="theory"?"Theory":"Numerical"} · ${s.topic} · ${s.level} (${s.qr})`),el("p",s.question.q),...s.question.o.map(o=>btn(o,()=>send(o))));}
  }
  async function send(choice){if(busy)return;busy=true;try{const r=await rpc("answer",{g:id,n:s.n,choice});if(s.mode==="normal"||s.mode==="practice"){clearInterval(loop);shown="end";const d=r.delta>0?"+"+r.delta:r.delta;body.replaceChildren(el("h2",s.mode==="normal"?`${r.ok?"Correct":"Not quite"}. Rating ${r.rating} (${d})`:`${r.ok?"Correct":"Not quite"}. Casual practice`),note(`Answer: ${r.answer}`),btn("Next question",async()=>play(await rpc("new_game",{m:s.mode})),"main"))}else await load()}finally{busy=false}}
  function tick(){if(!s||shown==="end")return;if(!s.starts){clock.textContent="–:––";if(!busy){busy=true;load().finally(()=>busy=false)}return}
    const now=Date.now()+offset;if(!s.question&&s.starts){if(now%2000<250){busy=true;load().finally(()=>busy=false)}return}
    if(s.mode==="practice"&&s.question){ // stopwatch: counts up, never auto-submits
      const t=Math.max(0,Math.floor((now-Date.parse(s.starts))/1000));
      clock.textContent=`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`;
      if(!busy&&shown!==s.n&&Date.parse(s.starts)<=now){busy=true;load().finally(()=>busy=false)}
      return}
    const wait=Date.parse(s.starts)-now,left=Math.max(0,Math.ceil((wait>0?wait:Date.parse(s.ends)-now)/1000));clock.textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}`;
    if(busy)return;if((s.mode==="normal"||s.mode==="practice")&&left===0&&s.question)send("");else if(s.question&&((wait<=0&&shown!==s.n)||left===0||((s.mode==="war"||s.mode==="rated_war")&&now%2000<250))){busy=true;load().finally(()=>busy=false)}}
  resume=()=>{if(clock.isConnected&&shown!=="end")load()};await load();if(s.question||!s.starts){clearInterval(loop);loop=setInterval(tick,250);tick()}
}

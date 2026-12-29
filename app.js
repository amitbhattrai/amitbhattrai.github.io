// Paste from Supabase: Project Settings → API
const URL_="https://betmlegdmhltgfdyunos.supabase.co", KEY="sb_publishable_W9hj-Lu2ocseV6RviRyGUA_T27M7eEm";
const view=document.getElementById("view"), who=document.getElementById("who");
let db, me, loop, selectedMode="casual", resume;
const el=(tag,text,props={})=>Object.assign(document.createElement(tag),{textContent:text},props);
const show=(...n)=>{clearInterval(loop);view.replaceChildren(...n)};
const btn=(t,f,c="")=>el("button",t,{onclick:f,className:c});
const field=(ph,type="text")=>el("input","",{placeholder:ph,type,ariaLabel:ph,autocomplete:type==="password"?"current-password":"off"});
const note=t=>el("p",t,{className:"dim"});
async function rpc(fn,args){const{data,error}=await db.rpc(fn,args);if(error){alert(error.message);throw error}return data}
const must=r=>{if(r.error){alert(r.error.message);throw r.error}return r.data};
function setMode(mode){selectedMode=mode;document.getElementById("casualTab").classList.toggle("active",mode==="casual");document.getElementById("ratedTab").classList.toggle("active",mode==="rated");if(db)home()}
document.getElementById("casualTab").onclick=()=>setMode("casual");
document.getElementById("ratedTab").onclick=()=>setMode("rated");

async function home(){
  const{data}=await db.auth.getSession();
  if(!data.session)return login();
  me=await rpc("my_profile");
  if(!me)return data.session.user.is_anonymous?guestName():setup();
  who.replaceChildren(el("span",`${me.username} · ${me.is_guest?"Guest":`Rating ${me.rating} · Best sprint ${me.best}`} · `,{className:"dim"}),
    el("a",me.is_guest?"Sign in / create account":"Sign out",{href:"#",onclick:async e=>{e.preventDefault();if(me.is_guest)return login();await db.auth.signOut();location.reload()}}));
  const c=new URLSearchParams(location.search).get("c");
  if(c){history.replaceState(null,"","/");await rpc("join_game",{g:c});return play(c)}
  if(selectedMode==="rated"){
    if(me.is_guest){show(el("h2","Rated play"),note("Rated games need an account."),btn("Sign in / create account",login,"main"),btn("Back to casual",()=>setMode("casual")));return}
    show(el("h2","Rated play"),note("Rated games affect your rating. You are matched only with another registered rated player."),
      btn("Rated Practice · one question",async()=>play(await rpc("new_game",{m:"normal"})),"main"),
      btn("Find rated opponent",async()=>play(await rpc("find_rated_game")),"main"));
    return;
  }
  const go=m=>async()=>play(await rpc("new_game",{m}));
  show(el("h2","Casual play"),note("Play freely. Casual games never change your rating."),
    btn("Practice · one question",go("practice")),
    btn("3-Minute Sprint · theory only",go("rush")),
    btn("Friend Duel · 3 minutes",go("war")),
    btn("Open Duels · join someone waiting",lobby));
}
async function lobby(){
  const list=await rpc("lobby");
  show(el("h2","Open casual duels"),...(list.length?list.map(g=>btn(`Play ${g.host}`,async()=>{await rpc("join_game",{g:g.id});play(g.id)})):[note("No one is waiting. Start a duel and you’ll appear here.")]),btn("Refresh",lobby),btn("Back",home));
}
if(!URL_)view.textContent="Setup needed: add your Supabase Project URL and publishable key in index.html (Supabase → Project Settings → API).";
else{db=supabase.createClient(URL_,KEY);home()}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&resume)resume()});

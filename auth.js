function login(){
  who.textContent="Sign in to play.";
  const email=field("Email","email"), pass=field("Password","password");
  show(el("h2","Sign in"),email,pass,
    btn("Sign in",async()=>{try{must(await db.auth.signInWithPassword({email:email.value.trim(),password:pass.value}));await home()}catch(e){}},"main"),
    btn("First time here? Sign up",()=>signup(email.value.trim())),
    btn("Continue as guest",guestStart));
}
async function guestStart(){
  const{data}=await db.auth.getSession();
  if(data.session?.user.is_anonymous)return home();
  const{error}=await db.auth.signInAnonymously();
  if(error)return alert(error.message);
  await home();
}
function guestName(){
  who.textContent="Playing as a guest.";
  const name=field("Display name (3–20 characters)");
  show(el("h2","Choose your name"),note("Guest games never affect ratings."),name,
    btn("Continue",async()=>{try{await rpc("claim_name",{name:name.value.trim()});await home()}catch(e){}},"main"));
}
// known = email already typed on the sign-in page. Nothing is sent until "Send code".
function signup(known=""){
  const email=field("Email","email"), step=el("div","");
  email.value=known;
  const send=btn("Send code",async()=>{
    const address=email.value.trim();
    if(!address||!email.checkValidity())return alert("Enter a valid email address.");
    send.disabled=true;
    const{error}=await db.auth.signInWithOtp({email:address});
    send.disabled=false;
    if(error)return alert(error.message);
    const code=field("Code from your email");
    code.inputMode="numeric";code.autocomplete="one-time-code";
    step.replaceChildren(note(`Code sent to ${address}.`),code,
      btn("Verify code",async()=>{try{must(await db.auth.verifyOtp({email:address,token:code.value.trim(),type:"email"}));await home()}catch(e){}},"main"));
    send.textContent="Resend code";code.focus();
  },"main");
  show(el("h2",known?"Confirm your email":"Enter your email"),email,send,step,btn("Back",login));
}
async function setup(){
  who.textContent="One last step.";
  const name=field("Username (3–20 letters, numbers, _)"), pass=field("Create password (8+ characters)","password");
  show(el("h2","Create your profile"),name,pass,btn("Save",async()=>{
    if(pass.value.length<8)return alert("Use at least 8 characters.");
    const{error}=await db.auth.updateUser({password:pass.value});
    if(error&&error.code!=="same_password")return alert(error.message);
    try{await rpc("claim_name",{name:name.value.trim()});await home()}catch(e){}
  },"main"));
}

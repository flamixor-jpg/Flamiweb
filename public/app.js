const $ = (id) => document.getElementById(id);
const state = { chats: [], activeId: null, busy: false, recognition: null };
const STORAGE_KEY = "flami_ai_1_chats";
const SETTINGS_KEY = "flami_ai_1_settings";

function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
function load(){
  try { state.chats = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { state.chats=[]; }
  const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
  document.body.dataset.theme = settings.theme || "obsidian";
  $("themeSelect").value = settings.theme || "obsidian";
  $("speakToggle").checked = Boolean(settings.speak);
  if(state.chats.length){ state.activeId = state.chats[0].id; }
  renderHistory(); renderMessages();
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state.chats)); }
function activeChat(){ return state.chats.find(c=>c.id===state.activeId); }
function newChat(){
  const chat={id:uid(),title:"Новый чат",messages:[],updated:Date.now()};
  state.chats.unshift(chat); state.activeId=chat.id; save(); renderHistory(); renderMessages(); closeSidebar();
  $("messageInput").focus();
}
function renderHistory(){
  const list=$("historyList"); list.innerHTML="";
  state.chats.forEach(chat=>{
    const b=document.createElement("button"); b.className="history-item"+(chat.id===state.activeId?" active":"");
    b.textContent=chat.title; b.title=chat.title; b.onclick=()=>{state.activeId=chat.id;renderHistory();renderMessages();closeSidebar();};
    list.appendChild(b);
  });
}
function renderMessages(){
  const chat=activeChat(), box=$("messages");
  box.innerHTML="";
  $("welcome").style.display=chat && chat.messages.length?"none":"block";
  if(!chat) return;
  chat.messages.forEach((m,index)=>appendMessage(m,index));
  scrollBottom();
}
function appendMessage(m,index){
  const box=$("messages"), row=document.createElement("div");
  row.className="message "+m.role;
  const avatar=document.createElement("div"); avatar.className="message-avatar"; avatar.textContent=m.role==="user"?"Я":"F";
  const body=document.createElement("div"); body.className="message-body"; body.textContent=m.text;
  row.append(avatar,body); box.appendChild(row);
  if(m.role==="assistant"){
    const actions=document.createElement("div"); actions.className="message-actions";
    const copy=document.createElement("button"); copy.className="mini-action"; copy.textContent="Копировать"; copy.onclick=()=>navigator.clipboard?.writeText(m.text).then(()=>toast("Скопировано"));
    const speak=document.createElement("button"); speak.className="mini-action"; speak.textContent="Озвучить"; speak.onclick=()=>speakText(m.text);
    actions.append(copy,speak); body.appendChild(actions);
  }
}
function scrollBottom(){ $("conversation").scrollTop=$("conversation").scrollHeight; }
function toast(text){ const el=$("toast"); el.textContent=text; el.classList.add("show"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove("show"),2600); }
function setBusy(value){
  state.busy=value; $("sendButton").disabled=value; $("messageInput").disabled=value;
  $("sendButton").innerHTML=value?"…":"<span>↑</span>";
  if(value){const t=document.createElement("div");t.id="typing";t.className="message assistant";t.innerHTML='<div class="message-avatar">F</div><div class="typing"><i></i><i></i><i></i></div>';$("messages").appendChild(t);scrollBottom();}
  else $("typing")?.remove();
}
async function sendMessage(text){
  text=(text||$("messageInput").value).trim();
  if(!text||state.busy)return;
  if(!activeChat()) newChat();
  const chat=activeChat();
  chat.messages.push({role:"user",text});
  if(chat.messages.length===1) chat.title=text.slice(0,34)+(text.length>34?"…":"");
  chat.updated=Date.now(); $("messageInput").value=""; resizeInput();
  $("welcome").style.display="none"; appendMessage(chat.messages.at(-1),chat.messages.length-1); renderHistory(); save(); setBusy(true);
  try{
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:chat.messages.map(({role,text})=>({role,text}))})});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"Ошибка сервера");
    chat.messages.push({role:"assistant",text:data.answer});
    if (window.flamiVoiceOnReply) window.flamiVoiceOnReply(data.answer);
    $("modelName").textContent="FLAMI AI 1.0";
    appendMessage(chat.messages.at(-1),chat.messages.length-1);
    if($("speakToggle").checked) speakText(data.answer);
  }catch(error){
    chat.messages.pop();
    toast(error.message||"Не удалось отправить сообщение");
    if (window.flamiVoiceOnError) window.flamiVoiceOnError();
    if(!chat.messages.length) $("welcome").style.display="block";
  }finally{setBusy(false);chat.updated=Date.now();save();renderHistory();scrollBottom();}
}
function resizeInput(){const el=$("messageInput");el.style.height="auto";el.style.height=Math.min(el.scrollHeight,160)+"px";}
function closeSidebar(){$("sidebar").classList.remove("open");}
function speakText(text){
  if(!("speechSynthesis" in window)){toast("Озвучивание не поддерживается браузером");return;}
  speechSynthesis.cancel(); const utterance=new SpeechSynthesisUtterance(text); utterance.lang="ru-RU"; speechSynthesis.speak(utterance);
}
async function checkStatus(){
  try{const r=await fetch("/api/status");const d=await r.json();$("statusDot").classList.toggle("online",d.configured);$("statusText").textContent=d.configured?"Сервер подключён":"Нужно настроить API";$("modelName").textContent="FLAMI AI 1.0";}
  catch{$("statusText").textContent="Сервер недоступен";}
}
function exportChat(){
  const chat=activeChat(); if(!chat||!chat.messages.length){toast("В этом чате пока нет сообщений");return;}
  const text=chat.messages.map(m=>(m.role==="user"?"Вы":"FLAMI AI")+":\n"+m.text).join("\n\n");
  const blob=new Blob([text],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(chat.title||"flami-chat").replace(/[^\p{L}\p{N}-]+/gu,"-")+".txt";a.click();URL.revokeObjectURL(url);
}
$("sendButton").onclick=()=>sendMessage();
$("messageInput").addEventListener("input",resizeInput);
$("messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
$("newChat").onclick=newChat;
$("menuButton").onclick=()=>$("sidebar").classList.add("open");
$("closeSidebar").onclick=closeSidebar;
$("exportButton").onclick=exportChat;
$("settingsButton").onclick=()=>$("settingsModal").hidden=false;
$("closeSettings").onclick=()=>$("settingsModal").hidden=true;
$("doneSettings").onclick=()=>{$("settingsModal").hidden=true;localStorage.setItem(SETTINGS_KEY,JSON.stringify({theme:$("themeSelect").value,speak:$("speakToggle").checked}));toast("Настройки сохранены");};
$("themeSelect").onchange=()=>{document.body.dataset.theme=$("themeSelect").value;};
document.querySelectorAll(".suggestion").forEach(b=>b.onclick=()=>sendMessage(b.dataset.prompt));
$("voiceButton").onclick=()=>{
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){toast("Голосовой ввод не поддерживается этим браузером");return;}
  if(state.recognition){state.recognition.stop();state.recognition=null;$("voiceHint").textContent="Голосовой ввод";return;}
  const recognition=new SpeechRecognition();state.recognition=recognition;recognition.lang="ru-RU";recognition.interimResults=false;
  $("voiceHint").textContent="Слушаю…";
  recognition.onresult=e=>{$("messageInput").value=e.results[0][0].transcript;resizeInput();};
  recognition.onerror=()=>toast("Не удалось распознать речь");
  recognition.onend=()=>{$("voiceHint").textContent="Голосовой ввод";state.recognition=null;};
  recognition.start();
};
load();checkStatus();

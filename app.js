const $=id=>document.getElementById(id);
let engine="free",ws=null,stream=null,recorder=null,recognition=null,timer=null,startedAt=0;
let currentEn="",currentZh="",finalEn="",finalZh="",lastSpoken="",history=[];
const accessPin=localStorage.getItem("easytrans_pin")||"";
const workerEndpoint="/api/token";
function setStatus(s){$("status").textContent=s}
function setEngine(v){engine=v;$("freeMode").classList.toggle("selected",v==="free");$("sonioxMode").classList.toggle("selected",v==="soniox");$("engineNote").textContent=v==="soniox"?"使用你在 Vercel 环境变量中配置的 Soniox API Key；长期密钥不会发送到浏览器。":"免费模式依赖浏览器语音识别，iPhone Safari 可能不支持；本版本尚未配置免费的翻译服务。"}
$("freeMode").onclick=()=>setEngine("free");$("sonioxMode").onclick=()=>setEngine("soniox");
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function addHistory(en,zh){if(!en&&!zh)return;history.unshift({en,zh});$("history").innerHTML=history.map(x=>`<p><b>${esc(x.en)}</b><br>${esc(x.zh)}</p>`).join("")}
function say(zh){if(!$("speak").checked||!zh||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(zh);u.lang="zh-CN";u.rate=Number($("voiceRate").value);const vs=speechSynthesis.getVoices();u.voice=vs.find(v=>v.lang.toLowerCase().startsWith("zh"))||null;speechSynthesis.speak(u)}
function paint(){if(currentEn){$("english").textContent=currentEn;$("english").classList.remove("empty")}if(currentZh){$("chinese").textContent=currentZh;$("chinese").classList.remove("empty")}}
function elapsed(){let s=Math.floor((Date.now()-startedAt)/1000);$("elapsed").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");if(s>=Number($("maxMinutes").value)*60){stopAll();setStatus("已达到本次时长上限");alert("已达到本次使用时长上限，翻译已停止。")}}
function startClock(){startedAt=Date.now();timer=setInterval(elapsed,500);$("start").disabled=true;$("stop").disabled=false}
async function start(){if(!window.isSecureContext){alert("麦克风需要 HTTPS。请通过 Vercel 部署后的 https 地址打开。");return}if(engine==="soniox")return startSoniox();startFree()}
async function startSoniox(){try{
 setStatus("正在取得安全临时密钥…");
 const pin=localStorage.getItem("easytrans_pin")||prompt("请输入部署时设置的 EasyTrans 访问密码（若未设置请留空）")||"";
 localStorage.setItem("easytrans_pin",pin);
 const kr=await fetch(workerEndpoint,{method:"POST",headers:{"Content-Type":"application/json","X-EasyTrans-Pin":pin},body:JSON.stringify({})});
 const kd=await kr.json();if(!kr.ok)throw new Error(kd.error||"无法获取 Soniox 临时密钥");
 const apiKey=kd.api_key;
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 if(!window.MediaRecorder)throw new Error("此浏览器不支持录音。请使用最新版本 iPhone Safari。");
 const mime=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(t=>MediaRecorder.isTypeSupported(t));
 recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
 ws=new WebSocket("wss://stt-rt.soniox.com/transcribe-websocket",["soniox-api-key",apiKey]);
 ws.onopen=()=>{ws.send(JSON.stringify({model:"stt-rt-v6",audio_format:"auto",language_hints:["en"],enable_language_identification:true,enable_endpoint_detection:true,translation:{type:"one_way",target_language:"zh"}}));recorder.start(250);startClock();setStatus("Soniox 正在收听")};
 recorder.ondataavailable=e=>{if(e.data?.size&&ws?.readyState===WebSocket.OPEN)ws.send(e.data)};
 ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch{return}if(d.error_code){setStatus("Soniox 错误");alert(d.error_message||"Soniox 返回错误");stopAll();return}
 let en="",zh="",enFinal=false,zhFinal=false;
 for(const t of(d.tokens||[])){if(t.translation_status==="translation"){zh+=t.text;if(t.is_final)zhFinal=true}else{en+=t.text;if(t.is_final)enFinal=true}}
 if(en){currentEn+=en;finalEn+=en}if(zh){currentZh+=zh;finalZh+=zh}paint();
 if($("latency").value==="live"&&zhFinal){say(currentZh);lastSpoken=currentZh;addHistory(currentEn.trim(),currentZh.trim());currentEn="";currentZh=""}
 if($("latency").value==="sentence"&&zhFinal){lastSpoken=currentZh;addHistory(currentEn.trim(),currentZh.trim());say(currentZh);currentEn="";currentZh=""}
 };
 ws.onerror=()=>setStatus("Soniox 连接错误");ws.onclose=()=>{if(startedAt)setStatus("连接已关闭")};
 }catch(e){setStatus("启动失败");stopAll();alert(e.message)}}
function startFree(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){setStatus("免费模式不可用");alert("当前 iPhone Safari 未提供网页语音识别接口。请切换 Soniox 模式。");return}
 recognition=new SR();recognition.lang="en-NZ";recognition.continuous=true;recognition.interimResults=true;
 recognition.onresult=e=>{let f="",i="";for(let n=e.resultIndex;n<e.results.length;n++){let t=e.results[n][0].transcript;if(e.results[n].isFinal)f+=t;else i+=t}if(f){currentEn+=f+" ";$("english").textContent=currentEn+i;$("chinese").textContent="免费模式尚未配置翻译服务。"}else $("english").textContent=currentEn+i};
 recognition.onerror=e=>setStatus("免费识别："+e.error);recognition.onend=()=>{if(startedAt&&engine==="free")try{recognition.start()}catch{}};
 try{recognition.start();startClock();setStatus("免费模式收听中（仅语音识别）")}catch(e){alert(e.message)}}
function stopAll(){if(timer)clearInterval(timer);timer=null;if(recorder&&recorder.state!=="inactive")try{recorder.stop()}catch{}if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}if(ws){try{if(ws.readyState===WebSocket.OPEN)ws.send("")}catch{}setTimeout(()=>{try{ws?.close()}catch{}ws=null},350)}if(recognition){try{recognition.onend=null;recognition.stop()}catch{}recognition=null}if(currentEn||currentZh)addHistory(currentEn.trim(),currentZh.trim());currentEn="";currentZh="";startedAt=0;$("start").disabled=false;$("stop").disabled=true;if(!$("status").textContent.includes("上限"))setStatus("已停止")}
$("start").onclick=start;$("stop").onclick=stopAll;$("clear").onclick=()=>{history=[];$("history").innerHTML=""};
if("wakeLock"in navigator&&$("keepAwake"))$("keepAwake").addEventListener("change",async()=>{if($("keepAwake").checked&&startedAt)try{await navigator.wakeLock.request("screen")}catch{}});

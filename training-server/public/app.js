(function(){
const $=id=>document.getElementById(id);
const GAMES=[
["teen_patti_2020","Teen Patti 20-20",["Player A","Player B"]],
["andar_bahar","Andar Bahar",["Andar","Bahar"]],
["roulette","Roulette",["Red","Black","Even","Odd","0"]],
["dragon_tiger","Dragon Tiger",["Dragon","Tiger","Tie"]],
["bakra_baccarat","Bakra / Baccarat",["Player","Banker","Tie","Player Pair","Banker Pair"]],
["poker_t20","Poker T20",["Player A","Player B","Board Win"]],
["32_cards","32 Cards",["Hand 8","Hand 9","Hand 10","Hand 11"]],
["lucky_7","Lucky 7",["Low (1-6)","Exact 7","High (8-13)","Red","Black"]],
["seven_up_down","Seven Up Seven Down",["Down (2-6)","Exact 7","Up (8-12)","Odd","Even","Double"]],
["sic_bo","Sic Bo",["Small (4-10)","Big (11-17)","Triple","Odd","Even"]],
["amar_akbar_anthony","Amar Akbar Anthony",["Amar","Akbar","Anthony","Red","Black"]],
["hi_low","Hi Low",["Higher","Lower","Same"]],
["craps","Craps",["Pass Line","Don't Pass","Field","7/11"]]
];
const SUITS=["♠","♥","♦","♣"],RANKS=["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
const REDS=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
function freshDeck(){const d=[];for(const s of SUITS)for(const r of RANKS)d.push(r+s);for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;}
let deck=freshDeck();
const drawOne=()=>{if(!deck.length)deck=freshDeck();return deck.pop();};
const drawHand=n=>{deck=freshDeck();return deck.splice(0,n);};
const rkVal=c=>{const r=(c||"7♠").slice(0,-1);const idx=RANKS.indexOf(r);return idx>=0?idx+2:7;};
const dVal=c=>((rkVal(c)-1)%6)+1;
function tpScore(cs){
const vs=cs.map(rkVal).sort((a,b)=>b-a);
const ss=cs.map(c=>(c||"").slice(-1));
const fl=ss[0]===ss[1]&&ss[1]===ss[2];
const asc=[...vs].sort((a,b)=>a-b);
const seq=(asc[1]===asc[0]+1&&asc[2]===asc[1]+1)||(asc[0]===2&&asc[1]===3&&asc[2]===14);
const top=(asc[0]===2&&asc[1]===3&&asc[2]===14)?3:asc[2];
if(vs[0]===vs[1]&&vs[1]===vs[2])return 6e6+vs[0]*1e4;
if(fl&&seq)return 5e6+top*1e4;
if(seq)return 4e6+top*1e4;
if(fl)return 3e6+vs[0]*1e4+vs[1]*100+vs[2];
let pr=0,kck=0;
if(vs[0]===vs[1]){pr=vs[0];kck=vs[2];}else if(vs[1]===vs[2]){pr=vs[1];kck=vs[0];}
if(pr)return 2e6+pr*1e4+kck;
return 1e6+vs[0]*1e4+vs[1]*100+vs[2];
}
const fc=c=>{const isRed=/[♥♦]/.test(String(c||""));return '<span style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:42px;border-radius:6px;background:#fef3c7;color:'+(isRed?"#dc2626":"#14080c")+';font-weight:800;font-size:11px;">'+c+'</span>';};
const bc=t=>'<span style="display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:30px;height:42px;border-radius:6px;background:#78350f;color:#fbbf24;border:1px solid #fbbf24;font-weight:800;font-size:9px;"><span>🂠</span><span>'+t+'</span></span>';
const bx=t=>'<span style="display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:7px;background:#78350f;color:#fbbf24;border:1px solid #fbbf24;font-weight:800;font-size:12px;">'+t+'</span>';
const S={gid:"teen_patti_2020",stake:1000,chips:[1000,5000,10000,50000,100000],round:101,sec:35,open:true,step:0,joker:drawOne(),jokerOpen:false,andar:[],bahar:[],cards:drawHand(9),num:17,msg:"BETS OPEN",state:{balance:5000000,bets:[]},busy:false};
const meta=()=>GAMES.find(g=>g[0]===S.gid)||GAMES[0];
window.uiState=window.uiState||{};
let dealIv=null,nextTo=null,tickIv=null,settledRd=0;
function clearTimers(){if(dealIv){clearInterval(dealIv);dealIv=null;}if(nextTo){clearTimeout(nextTo);nextTo=null;}}
function nextRound(){clearTimers();settledRd=0;S.round+=1;S.sec=35;S.open=true;S.step=0;S.joker=drawOne();S.jokerOpen=false;S.andar=[];S.bahar=[];S.cards=drawHand(9);S.num=Math.floor(Math.random()*37);S.msg="BETS OPEN";paint();}
function stageHtml(){
const g=S.gid;
if(g==="roulette"){const bg=S.num===0?"#10b981":(REDS.includes(S.num)?"#ef4444":"#18181b");return '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;margin-bottom:8px;font-size:12px;"><span>'+(S.open?"Bets Open - Awaiting Spin":"Result Pocket")+'</span><span style="width:42px;height:42px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:'+bg+';color:#fff;font-weight:800;border:2px solid #fbbf24;">'+S.num+'</span></div>';}
if(g==="andar_bahar"){return '<div style="display:grid;grid-template-columns:76px 1fr 1fr;gap:6px;margin-bottom:8px;font-size:11px;"><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #d97706;"><b style="color:#fbbf24;">Joker</b><div style="margin-top:4px;">'+(S.jokerOpen?fc(S.joker):bc("JOK"))+'</div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Andar ('+S.andar.length+')</b><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">'+(S.andar.length?S.andar.map(fc).join(""):"...")+'</div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Bahar ('+S.bahar.length+')</b><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">'+(S.bahar.length?S.bahar.map(fc).join(""):"...")+'</div></div></div>';}
if(g==="32_cards"){return '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px;font-size:11px;">'+["8","9","10","11"].map((k,i)=>'<div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">H'+k+'</b><div style="margin-top:4px;">'+(S.step>i?fc(S.cards[i]):bc(k))+'</div></div>').join("")+'</div>';}
if(g==="bakra_baccarat"){return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;font-size:11px;"><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Player (3 Slots)</b><div style="display:flex;gap:4px;margin-top:4px;">'+(S.step>=1?fc(S.cards[0]):bc("P1"))+(S.step>=3?fc(S.cards[2]):bc("P2"))+(S.step>=5?fc(S.cards[4]):bc("P3"))+'</div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Banker (3 Slots)</b><div style="display:flex;gap:4px;margin-top:4px;">'+(S.step>=2?fc(S.cards[1]):bc("B1"))+(S.step>=4?fc(S.cards[3]):bc("B2"))+(S.step>=6?fc(S.cards[5]):bc("B3"))+'</div></div></div>';}
if(g==="poker_t20"){return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;font-size:11px;"><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Player A</b><div style="display:flex;gap:4px;margin-top:4px;">'+(S.step>=1?fc(S.cards[0]):bc("A1"))+(S.step>=3?fc(S.cards[2]):bc("A2"))+'</div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Player B</b><div style="display:flex;gap:4px;margin-top:4px;">'+(S.step>=2?fc(S.cards[1]):bc("B1"))+(S.step>=4?fc(S.cards[3]):bc("B2"))+'</div></div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;margin-bottom:8px;font-size:11px;"><b style="color:#fbbf24;">Community (5 Cards)</b><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">'+(S.step>=5?fc(S.cards[4]):bc("F1"))+(S.step>=5?fc(S.cards[5]):bc("F2"))+(S.step>=5?fc(S.cards[6]):bc("F3"))+(S.step>=6?fc(S.cards[7]):bc("T1"))+(S.step>=7?fc(S.cards[8]):bc("R1"))+'</div></div>';}
if(g==="dragon_tiger"){return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;font-size:11px;"><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Dragon</b><div style="margin-top:4px;">'+(S.step>=1?fc(S.cards[0]):bc("D1"))+'</div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Tiger</b><div style="margin-top:4px;">'+(S.step>=2?fc(S.cards[1]):bc("T1"))+'</div></div></div>';}
if(g==="lucky_7"){return '<div style="padding:8px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;font-size:11px;"><div><b style="color:#fbbf24;">Lucky 7 Card</b><div style="color:#fef3c7;margin-top:2px;">Low (1-6) · Exact 7 · High (8-13)</div></div><div>'+(S.step>=1?fc(S.cards[0]):bc("7C"))+'</div></div>';}
if(g==="seven_up_down"){const d1=dVal(S.cards[0]),d2=dVal(S.cards[1]),tot=d1+d2;return '<div style="padding:8px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;font-size:11px;"><div><b style="color:#fbbf24;">7 Up / 7 Down (2 Dice)</b><div style="color:#fef3c7;margin-top:2px;">2-6 Down · 7 Exact · 8-12 Up'+(S.step>=1?' · Sum '+tot:'')+'</div></div><div style="display:flex;gap:6px;">'+(S.step>=1?bx(d1)+bx(d2):bc("D1")+bc("D2"))+'</div></div>';}
if(g==="sic_bo"||g==="craps"){const d1=dVal(S.cards[0]),d2=dVal(S.cards[1]);return '<div style="padding:8px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;font-size:11px;"><b style="color:#fbbf24;">'+(g==="sic_bo"?"Sic Bo Dice":"Craps Dice")+'</b><div style="display:flex;gap:6px;">'+(S.step>=1?bx(d1)+bx(d2):bc("D1")+bc("D2"))+'</div></div>';}
if(g==="amar_akbar_anthony"){return '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px;font-size:11px;">'+["Amar","Akbar","Anthony"].map((n,i)=>'<div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">'+n+'</b><div style="margin-top:4px;">'+(S.step>i?fc(S.cards[i]):bc(n[0]))+'</div></div>').join("")+'</div>';}
if(g==="hi_low"){return '<div style="padding:8px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;font-size:11px;"><b style="color:#fbbf24;">Hi Low</b><div style="display:flex;gap:6px;">'+fc(S.cards[0])+(S.step>=2?fc(S.cards[1]):bc("NEXT"))+'</div></div>';}
const seq=["A1","B1","A2","B2","A3","B3"],sl=k=>S.step>seq.indexOf(k)?fc(S.cards[seq.indexOf(k)]):bc(k);
return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;font-size:11px;"><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Player A (A1 -> A2 -> A3)</b><div style="display:flex;gap:4px;margin-top:4px;">'+sl("A1")+sl("A2")+sl("A3")+'</div></div><div style="padding:6px;border-radius:8px;background:#1f0d13;border:1px solid #78350f;"><b style="color:#fbbf24;">Player B (B1 -> B2 -> B3)</b><div style="display:flex;gap:4px;margin-top:4px;">'+sl("B1")+sl("B2")+sl("B3")+'</div></div></div>';
}
function paint(){
window.uiState.selectedGameId=S.gid;
const m=meta(),gb=$("gamesBar");
if(gb){gb.style.cssText="display:flex;flex-wrap:wrap;gap:6px;";gb.innerHTML=GAMES.map(g=>{const on=g[0]===S.gid;return '<button type="button" data-gid="'+g[0]+'" style="padding:6px 10px;border-radius:8px;border:1px solid '+(on?"#fbbf24":"#78350f")+";background:"+(on?"#d97706":"#1f0d13")+";color:"+(on?"#14080c":"#fef3c7")+';font-size:11px;font-weight:700;">'+g[1]+'</button>';}).join("");}
const sel=$("selectionSelect");
if(sel){const want=m[2].join("|");if(sel.dataset.opts!==want){sel.innerHTML=m[2].map(o=>'<option value="'+o+'">'+o+'</option>').join("");sel.dataset.opts=want;}}
const cr=$("chipsRow");
if(cr){cr.style.cssText="display:flex;flex-wrap:wrap;gap:6px;";cr.innerHTML=S.chips.map(c=>'<button type="button" data-chip="'+c+'" style="padding:6px 10px;border-radius:8px;border:1px solid #d97706;background:'+(S.stake===c?"#d97706":"#1f0d13")+";color:"+(S.stake===c?"#14080c":"#fef3c7")+';font-size:12px;font-weight:700;">'+c+'</button>').join("");}
if($("selectedStakeDisplay"))$("selectedStakeDisplay").textContent=String(S.stake);
if($("statusBanner"))$("statusBanner").textContent=m[1]+" · Round #"+S.round+" · "+S.msg;
let stg=$("embeddedLiveStage");
if(!stg){stg=document.createElement("div");stg.id="embeddedLiveStage";stg.className="card";const ch=$("chipsRow")&&$("chipsRow").closest(".card");if(ch&&ch.parentElement)ch.parentElement.insertBefore(stg,ch);else document.body.prepend(stg);}
stg.style.cssText="display:block;margin:10px 0;padding:10px;border:1px solid #d97706;border-radius:10px;background:#14080c;color:#fef3c7;";
stg.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;"><b style="color:#fbbf24;">'+m[1]+' · #'+S.round+'</b><span>'+(S.open?'<b style="color:#34d399;">BETS OPEN</b>':'<b style="color:#f87171;">BETS CLOSED</b>')+' · '+S.sec+'s</span></div>'+stageHtml()+'<div style="margin-bottom:8px;font-size:11px;color:#fcd34d;font-weight:700;">'+S.msg+'</div><div style="display:flex;gap:8px;"><button type="button" id="gbDealBtn" style="padding:6px 10px;border-radius:8px;border:1px solid #fbbf24;background:#1f0d13;color:#fbbf24;font-size:11px;font-weight:700;">Deal Round</button><button type="button" id="gbSettleBtn" style="padding:6px 10px;border-radius:8px;border:1px solid #d97706;background:#d97706;color:#14080c;font-size:11px;font-weight:700;">Settle Round</button></div>';
const st=S.state||{},acc=(st.accounts||[]).find(a=>a.id===st.currentUserId)||(st.accounts&&st.accounts[0])||{balance:st.balance!==undefined?st.balance:5000000};
if($("balanceBadge"))$("balanceBadge").textContent="Balance: "+Number(acc.balance!==undefined?acc.balance:5000000)+" PTS";
const tb=$("betsTableBody"),bets=Array.isArray(st.bets)?st.bets.slice(-10).reverse():[];
if(tb)tb.innerHTML=bets.length?bets.map(b=>'<tr><td>'+(b.gameName||b.gameId||m[1])+'</td><td>'+(b.selection||"-")+'</td><td>'+(b.stake||0)+'</td><td>'+(b.window||"AUTO")+'</td><td>'+(b.status||"PLACED")+'</td></tr>').join(""):'<tr><td colspan="5">No simulated bets yet</td></tr>';
}
function winCheck(gid,pick,cards,num,andar,bahar){
const p=String(pick||"").toLowerCase();
if(gid==="teen_patti_2020"){const a=tpScore([cards[0],cards[2],cards[4]]),b=tpScore([cards[1],cards[3],cards[5]]);return p.includes("a")?a>b:b>a;}
if(gid==="poker_t20"){const a=tpScore([cards[0],cards[2],cards[4]]),b=tpScore([cards[1],cards[3],cards[5]]);return p.includes("a")?a>b:b>a;}
if(gid==="andar_bahar")return p.includes("andar")?andar.length>=bahar.length:bahar.length>andar.length;
if(gid==="roulette"){const red=REDS.includes(num);if(p==="0")return num===0;if(p==="red")return num>0&&red;if(p==="black")return num>0&&!red;if(p==="even")return num>0&&num%2===0;if(p==="odd")return num>0&&num%2===1;}
if(gid==="dragon_tiger"){const d=rkVal(cards[0]),t=rkVal(cards[1]);if(p.includes("tie"))return d===t;return p.includes("dragon")?d>t:t>d;}
if(gid==="bakra_baccarat"){const pv=(rkVal(cards[0])+rkVal(cards[2]))%10,bv=(rkVal(cards[1])+rkVal(cards[3]))%10;if(p.includes("tie"))return pv===bv;if(p.includes("player pair"))return rkVal(cards[0])===rkVal(cards[2]);if(p.includes("banker pair"))return rkVal(cards[1])===rkVal(cards[3]);return p.includes("player")?pv>bv:bv>pv;}
if(gid==="lucky_7"){const v=rkVal(cards[0]);if(p.includes("7")&&!p.includes("low")&&!p.includes("high"))return v===7;if(p.includes("low"))return v>=1&&v<=6;if(p.includes("high"))return v>=8&&v<=13;if(p==="red")return /[♥♦]$/.test(cards[0]||"");if(p==="black")return /[♠♣]$/.test(cards[0]||"");}
if(gid==="seven_up_down"){const d1=dVal(cards[0]),d2=dVal(cards[1]),s=d1+d2;if(p.includes("7"))return s===7;if(p.includes("down"))return s>=2&&s<=6;if(p.includes("up"))return s>=8&&s<=12;if(p==="odd")return s%2===1;if(p==="even")return s%2===0;if(p==="double")return d1===d2;}
return Math.random()>=0.5;
}
function settleNow(autoNext){
if(settledRd===S.round)return;settledRd=S.round;clearTimers();
S.open=false;S.step=9;S.jokerOpen=true;
const cur=S.state||{balance:5000000,bets:[]};
let bal=Number(cur.balance!==undefined?cur.balance:5000000);
const bets=Array.isArray(cur.bets)?cur.bets.slice():[];
let w=0,l=0;
const nextBets=bets.map(b=>{if(!b||b.status!=="PLACED")return b;const stk=Number(b.stake)||0;if(winCheck(b.gameId||S.gid,b.selection,S.cards,S.num,S.andar,S.bahar)){bal+=stk*2;w+=1;return Object.assign({},b,{status:"WON"});}l+=1;return Object.assign({},b,{status:"LOST"});});
S.state=Object.assign({},cur,{balance:bal,bets:nextBets});
S.msg="SETTLED ("+w+" WON / "+l+" LOST)";paint();
fetch("/api/settle",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({settlements:nextBets.map((b,i)=>({id:b.id??i,status:b.status})),balance:bal})}).catch(()=>{});
if(autoNext)nextTo=setTimeout(nextRound,4000);
}
function startDeal(){
if(dealIv)return;clearTimers();settledRd=0;
S.open=false;S.sec=0;S.step=0;S.andar=[];S.bahar=[];S.jokerOpen=true;
S.cards=drawHand(9);S.num=Math.floor(Math.random()*37);S.msg="BETS CLOSED · DEALING";paint();
const seq=["A1","B1","A2","B2","A3","B3"],pk=["HOLE A1","HOLE B1","HOLE A2","HOLE B2","FLOP (3 CARDS)","TURN","RIVER"],maxS=S.gid==="poker_t20"?7:6;
dealIv=setInterval(()=>{
S.step+=1;
if(S.gid==="andar_bahar"){const c=drawOne();if(S.step%2===1)S.andar.push(c);else S.bahar.push(c);S.msg="DEALT "+c+" -> "+(S.step%2===1?"ANDAR":"BAHAR");paint();if(c[0]===S.joker[0]||S.step>=8)settleNow(true);}
else if(S.gid==="roulette"){S.msg="SPUN POCKET "+S.num;paint();settleNow(true);}
else{const lbl=S.gid==="poker_t20"?(pk[S.step-1]||S.step):(seq[S.step-1]||S.step);S.msg="DEALT "+lbl;paint();if(S.step>=maxS)settleNow(true);}
},2500);
}
async function pull(){try{const r=await fetch("/api/state");if(r.ok){const d=await r.json();if(d&&(Array.isArray(d.bets)||d.balance!==undefined||Array.isArray(d.accounts)))S.state=d;paint();}}catch(_){}}
async function place(){if(S.busy||!S.open)return;S.busy=true;const m=meta(),sel=$("selectionSelect"),pick=(sel&&sel.value)||m[2][0];let ok=false;try{const r=await fetch("/api/bet",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gameId:S.gid,gameName:m[1],selection:pick,stake:S.stake})});if(r.ok){const d=await r.json();if(d&&(d.state||Array.isArray(d.bets)||d.balance!==undefined)){S.state=d.state||d;S.msg="Bet placed: "+S.stake+" PTS on "+pick;ok=true;paint();}}}catch(_){}if(!ok){const cur=S.state||{balance:5000000,bets:[]};const bal=Math.max(0,Number(cur.balance!==undefined?cur.balance:5000000)-S.stake);const bets=Array.isArray(cur.bets)?cur.bets.slice():[];bets.push({gameId:S.gid,gameName:m[1],selection:pick,stake:S.stake,window:"AUTO",status:"PLACED"});S.state=Object.assign({},cur,{balance:bal,bets});S.msg="Bet placed: "+S.stake+" PTS on "+pick;paint();}S.busy=false;}
async function undo(){try{const r=await fetch("/api/bet/undo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gameId:S.gid})});if(r.ok){const d=await r.json();if(d&&(d.state||Array.isArray(d.bets))){S.state=d.state||d;S.msg="Last bet undone";paint();return;}}}catch(_){}if(S.state&&Array.isArray(S.state.bets)&&S.state.bets.length){const last=S.state.bets.pop();S.state.balance=Number(S.state.balance||5000000)+Number((last&&last.stake)||0);S.msg="Last bet undone";paint();}}
document.addEventListener("click",e=>{
const g=e.target&&e.target.closest("#gamesBar button[data-gid]");if(g){S.gid=g.dataset.gid;nextRound();return;}
const c=e.target&&e.target.closest("#chipsRow button[data-chip]");if(c){S.stake=Number(c.dataset.chip)||1000;paint();return;}
if(e.target&&e.target.closest("#btnPlaceBet"))place();
if(e.target&&e.target.closest("#btnUndo"))undo();
if(e.target&&e.target.closest("#btnDouble")){S.stake=S.stake*2;paint();}
if(e.target&&e.target.closest("#btnRepeat"))place();
if(e.target&&e.target.closest("#gbDealBtn"))startDeal();
if(e.target&&e.target.closest("#gbSettleBtn"))settleNow(false);
});
if(!tickIv)tickIv=setInterval(()=>{if(S.open){S.sec-=1;if(S.sec<=0){S.sec=0;startDeal();}paint();}},1000);
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{paint();pull();});else{paint();pull();}
})();

(function(){
if(document.getElementById("gb9HierPanel"))return;
const st=document.createElement("style");
st.textContent="#gb9Fab{position:fixed;right:12px;bottom:14px;z-index:9999;background:#f59e0b;color:#090b0f;border:none;border-radius:999px;padding:10px 14px;font-weight:700;font-size:12px}#gb9HierPanel{display:none;position:fixed;inset:12px;z-index:10000;background:#11141a;color:#f3f4f6;border:1px solid #2a303c;border-radius:14px;padding:14px;overflow:auto;font-size:13px}#gb9HierPanel input,#gb9HierPanel select{background:#1b2029;color:#fff;border:1px solid #343c4b;border-radius:8px;padding:6px 8px;font-size:12px;margin:2px}#gb9HierPanel button{background:#252c38;color:#fff;border:1px solid #3c4658;border-radius:8px;padding:6px 10px;font-size:12px;margin:2px}#gb9HierPanel button.gold{background:#f59e0b;color:#090b0f;font-weight:700}.gb9-box{background:#171b23;border:1px solid #262c38;border-radius:10px;padding:10px;margin-bottom:10px}.gb9-row{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid #232934}";
document.head.appendChild(st);
const fab=document.createElement("button");
fab.id="gb9Fab";fab.textContent="Hierarchy / ID";
document.body.appendChild(fab);
const pnl=document.createElement("div");
pnl.id="gb9HierPanel";
let h='<div style="display:flex;justify-content:space-between">';
h+='<b style="color:#f59e0b">Hierarchy</b>';
h+='<button id="gb9Close">Close</button></div>';
h+='<div id="gb9St" style="color:#fbbf24"></div>';
h+='<div class="gb9-box"><input id="gb9U" placeholder="User">';
h+='<input id="gb9P" type="password" placeholder="Pass">';
h+='<button class="gold" id="gb9LoginBtn">Login</button>';
h+='';
h+='<div><input id="gb9PwU" placeholder="Target (blank=self)">';
h+='<input id="gb9PwV" type="password" placeholder="New pass">';
h+='<button class="gold" id="gb9PwBtn">Change Pass</button></div></div>';
h+='<div id="gb9Mint" class="gb9-box" style="display:none"><b>Mint</b> ';
h+='<button class="gold" data-m="1000000">+1M</button>';
h+='<button class="gold" data-m="2000000">+2M</button>';
h+='<button class="gold" data-m="5000000">+5M</button>';
h+='<button class="gold" data-m="10000000">+10M</button><br>';
h+='<input id="gb9MCust" type="number" placeholder="Custom">';
h+='<button id="gb9MCustBtn">Mint</button></div>';
h+='<div id="gb9Cr" class="gb9-box" style="display:none"><b>Create</b><br>';
h+='<input id="gb9NU" placeholder="New user">';
h+='<input id="gb9NP" type="password" placeholder="Pass">';
h+='<select id="gb9NR"><option value="ADMIN">ADMIN</option>';
h+='<option value="SUPERMASTER">SUPERMASTER</option>';
h+='<option value="MASTER">MASTER</option>';
h+='<option value="USER" selected>USER</option></select>';
h+='<input id="gb9NA" type="number" value="0"><button class="gold" id="gb9CrBtn">Create</button></div>';
h+='<div class="gb9-box"><b>Accounts</b><div id="gb9List"></div></div>';
h+='<div class="gb9-box"><b>Reports</b><pre id="gb9Rep"></pre></div>';
pnl.innerHTML=h;
document.body.appendChild(pnl);
const msg=t=>{const e=document.getElementById("gb9St");if(e)e.textContent=t;};
const api=(u,b)=>fetch(u,b?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}:undefined).then(r=>r.json());
function draw(st){
const cur=(st&&st.accounts&&st.accounts[st.currentUserId])||Object.values((st&&st.accounts)||{}).find(a=>a.id!=="demo_user")||{id:"hierarchy_guest",username:"Hierarchy Operator",role:"OPERATOR",balance:0};
const isD=cur.role==="DEMO"||st.currentUserId==="demo_user";
const isS=cur.role==="SUPER_ADMIN";
msg((cur.username||cur.id||"Hierarchy Operator")+" ["+(cur.role||"OPERATOR")+"] | "+Number(cur.balance||0).toLocaleString("en-IN")+" PTS");
document.getElementById("gb9Mint").style.display=isS?"block":"none";
document.getElementById("gb9Cr").style.display=!isD&&cur.role!=="USER"?"block":"none";
const rows=Object.values(st.accounts||{}).filter(a=>a.id!=="demo_user");
document.getElementById("gb9List").innerHTML=rows.map(a=>'<div class="gb9-row"><div><b>'+(a.username||a.id)+'</b> ('+a.role+') — '+Number(a.balance||0).toLocaleString("en-IN")+'</div><div><button data-a="dep" data-u="'+a.id+'">Deposit</button><button data-a="wit" data-u="'+a.id+'">Withdraw</button><button data-a="rep" data-u="'+a.id+'">Reports</button><button data-a="pw" data-u="'+a.id+'">Pass</button>'+(isS?'<button data-a="pwr" data-u="'+a.id+'">Powers</button>':'')+'</div></div>').join("");
}
fab.onclick=async()=>{pnl.style.display=pnl.style.display==="block"?"none":"block";draw(await api("/api/state"));};
document.getElementById("gb9Close").onclick=()=>{pnl.style.display="none";};
document.getElementById("gb9LoginBtn").onclick=async()=>{
const r=await api("/api/auth/login",{username:document.getElementById("gb9U").value,password:document.getElementById("gb9P").value});
r.ok?draw(r.state):msg(r.detail||"Login failed");
};
document.getElementById("gb9PwBtn").onclick=async()=>{
const r=await api("/api/hierarchy/password",{targetId:document.getElementById("gb9PwU").value.trim()||undefined,newPassword:document.getElementById("gb9PwV").value});
msg(r.detail||(r.ok?"Password updated":"Failed"));
};
document.querySelectorAll("[data-m]").forEach(b=>b.onclick=async()=>{const r=await api("/api/hierarchy/mint",{
amount:Number(b.dataset.m)});if(r.ok){draw(r.state);msg((r.detail||"Updated")+" | "+Number((r.state&&r.state.balance)||0).toLocaleString("en-IN")+" PTS");}else{msg(r.detail||"Action failed");}});
document.getElementById("gb9MCustBtn").onclick=async()=>{const r=await api("/api/hierarchy/mint",{amount:Number(document.getElementById("gb9MCust").value)});if(r.ok){draw(r.state);msg((r.detail||"Updated")+" | "+Number((r.state&&r.state.balance)||0).toLocaleString("en-IN")+" PTS");}else{msg(r.detail||"Action failed");}};
document.getElementById("gb9CrBtn").onclick=async()=>{
const r=await api("/api/hierarchy/create",{
username:document.getElementById("gb9NU").value,
password:document.getElementById("gb9NP").value,
role:document.getElementById("gb9NR").value,
initialBalance:Number(document.getElementById("gb9NA").value||0)
});
if(r.ok){draw(r.state);msg((r.detail||"Updated")+" | "+Number((r.state&&r.state.balance)||0).toLocaleString("en-IN")+" PTS");}else{msg(r.detail||"Action failed");}
};
document.getElementById("gb9List").onclick=async e=>{
const b=e.target.closest("button[data-a]");if(!b)return;
const a=b.dataset.a,u=b.dataset.u;
if(a==="dep"||a==="wit"){
const amt=Number(prompt(a.toUpperCase()+" PTS for "+u+":","1000"));if(!amt)return;
const r=await api("/api/hierarchy/transfer",{targetId:u,action:a==="dep"?"DEPOSIT":"WITHDRAW",amount:amt});
if(r.ok){draw(r.state);msg((r.detail||"Updated")+" | "+Number((r.state&&r.state.balance)||0).toLocaleString("en-IN")+" PTS");}else{msg(r.detail||"Action failed");}
}
if(a==="rep"){
const r=await fetch("/api/hierarchy/reports?accountId="+encodeURIComponent(u)).then(x=>x.json());const rows=r.ledger||r.reports||[];document.getElementById("gb9Rep").textContent=JSON.stringify(rows,null,2);msg(r.ok?"Loaded "+rows.length+" report entries for "+u:(r.detail||"Report load failed"));
}else if(a==="pw"){
const np=prompt("New password for "+u+":");if(!np)return;
const r=await api("/api/hierarchy/password",{targetId:u,newPassword:np});msg(r.detail);
}else if(a==="pwr"){
const r=await api("/api/hierarchy/powers",{targetId:u,powers:{site_controls:confirm("site_controls?"),game_controls:confirm("game_controls?"),house_engine:confirm("house_engine?"),branding_postings:confirm("branding_postings?")}});
msg(r.ok?"Powers updated":r.detail);
};
};
})();

(function(){
let tab="CLIENTS", stFilter="ALL", qText="";
  const shell=document.getElementById("gb9AdminShell");
  const body=document.getElementById("gb9AdmBody");
  function accList(){
    const st=S.state||{};
    const raw=Array.isArray(st.accounts)?st.accounts:Object.values(st.accounts||{});
    return raw.filter(a=>a&&a.id!=="demo_user");
  }
  function renderClients(){
    if(!body)return;
    const rows=accList().filter(a=>{
      const act=a.active!==false;
      if(stFilter==="ACTIVE"&&!act)return false;
      if(stFilter==="DEACTIVE"&&act)return false;
      if(qText&&!String((a.username||"")+(a.id||"")+(a.role||"")).toLowerCase().includes(qText.toLowerCase()))return false;
      return true;
    });
    body.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><button type="button" data-sf="ALL" class="gb9-atab'+(stFilter==="ALL"?' on':'')+'">All</button><button type="button" data-sf="ACTIVE" class="gb9-atab'+(stFilter==="ACTIVE"?' on':'')+'">Active User</button><button type="button" data-sf="DEACTIVE" class="gb9-atab'+(stFilter==="DEACTIVE"?' on':'')+'">Deactive User</button><input id="gb9AdmSearch" class="inp" style="max-width:170px;padding:5px 8px;font-size:11px" placeholder="Search client..." value="'+qText+'"><button type="button" id="gb9AdmReset" class="gb9-atab">Reset</button></div><div style="overflow-x:auto"><table class="gb9-adm-grid"><thead><tr><th>User Name</th><th>Balance</th><th>Exp Limit</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>'+(rows.length?rows.map(a=>'<tr><td><b>'+(a.username||a.id)+'</b></td><td>'+Number(a.balance||0).toLocaleString("en-IN")+'</td><td>'+Number(a.exposureLimit||100000).toLocaleString("en-IN")+'</td><td>'+(a.role||"USER")+'</td><td>'+(a.active===false?"DEACTIVE":"ACTIVE")+'</td><td><button type="button" class="gb9-act-mini" data-act="D" data-uid="'+a.id+'">D</button><button type="button" class="gb9-act-mini" data-act="W" data-uid="'+a.id+'">W</button><button type="button" class="gb9-act-mini" data-act="L" data-uid="'+a.id+'">L</button><button type="button" class="gb9-act-mini" data-act="C" data-uid="'+a.id+'">C</button><button type="button" class="gb9-act-mini" data-act="P" data-uid="'+a.id+'">P</button><button type="button" class="gb9-act-mini" data-act="S" data-uid="'+a.id+'">S</button></td></tr>').join(""):'<tr><td colspan="6">No matching hierarchy accounts</td></tr>')+'</tbody></table></div><div id="gb9AdmActionBox" class="gb9-adm-box">Select D, W, L, C, P, or S on a client row.</div>';
  }
  window.gb9RenderClients=renderClients;
  document.getElementById("gb9AdmClose").onclick=()=>shell.classList.remove("open");
  shell.querySelector(".gb9-adm-tabs").onclick=e=>{
    const b=e.target.closest("button[data-atab]");
    if(!b)return;
    tab=b.dataset.atab;
    shell.querySelectorAll("button[data-atab]").forEach(x=>x.classList.toggle("on",x===b));
    if(tab==="CLIENTS")renderClients();
    else if(typeof window.gb9RenderOtherTabs==="function")window.gb9RenderOtherTabs(tab,body);
  };
  body.onclick=e=>{
    const sf=e.target.closest("button[data-sf]");
    if(sf){stFilter=sf.dataset.sf;renderClients();return;}
    if(e.target.id==="gb9AdmReset"){stFilter="ALL";qText="";renderClients();return;}
    const actBtn=e.target.closest("button[data-act]");
    if(actBtn&&typeof window.gb9RunRowAction==="function")window.gb9RunRowAction(actBtn.dataset.act,actBtn.dataset.uid);
  };
  body.oninput=e=>{if(e.target.id==="gb9AdmSearch"){qText=e.target.value;renderClients();}};
  const fab=document.getElementById("gb9Fab");
  if(fab)fab.onclick=()=>{shell.classList.add("open");renderClients();};
  if(document.getElementById("gb9AdminShell"))return;
  const s=document.createElement("style");
  s.textContent=`
    #gb9AdminShell{display:none;position:fixed;inset:0;z-index:90;background:#14080c;color:#fef3c7;overflow:auto;padding:12px}
    #gb9AdminShell.open{display:block}
    .gb9-adm-top{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;border-bottom:1px solid #d97706;padding-bottom:8px;margin-bottom:10px}
    .gb9-adm-tabs{display:flex;flex-wrap:wrap;gap:6px}
    .gb9-atab{background:#1f0d13;color:#fbbbf24;border:1px solid #78350f;border-radius:7px;padding:6px 9px;font-size:11px;font-weight:700;cursor:pointer}
    .gb9-atab.on{background:#d97706;color:#14080c}
    .gb9-adm-grid{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}
    .gb9-adm-grid th,.gb9-adm-grid td{padding:6px 5px;border-bottom:1px solid rgba(254,243,199,.14);text-align:left;white-space:nowrap}
    .gb9-adm-grid th{color:#fbbbf24}
    .gb9-act-mini{padding:3px 6px;border-radius:5px;border:1px solid #d97706;background:#1f0d13;color:#fef3c7;font-size:10px;font-weight:700;cursor:pointer;margin-right:2px}
    .gb9-adm-box{background:#1f0d13;border:1px solid #78350f;border-radius:8px;padding:10px;margin-top:8px;font-size:12px}
  `;
  document.head.appendChild(s);
  const el=document.createElement("section");
  el.id="gb9AdminShell";
  el.innerHTML='<div class="gb9-adm-top"><b style="color:#fbbbf24;font-size:14px">Hierarchy & Admin Panel</b><div class="gb9-adm-tabs"><button type="button" data-atab="CLIENTS" class="gb9-atab on">List Of Clients</button><button type="button" data-atab="ADD" class="gb9-atab">Add Account</button><button type="button" data-atab="LIVE" class="gb9-atab">Live Market</button><button type="button" data-atab="REPORTS" class="gb9-atab">Reports</button><button type="button" id="gb9AdmClose" class="gb9-atab">Close</button></div></div><div id="gb9AdmBody"></div>';
  document.body.appendChild(el);
})();

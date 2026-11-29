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
const fc=c=>'<span style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:42px;border-radius:6px;background:#fef3c7;color:#14080c;font-weight:800;font-size:11px;">'+c+'</span>';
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

const ui=App.ui;
// สีตามความหมายของสถานะ (ดู DESIGN.md)
ui.tone=t=>/ไม่สำเร็จ|คืนเงิน|ยกเลิก/.test(t)?'bad':/^(สำเร็จ|เสร็จ|ยืนยันแล้ว|เซ็นแล้ว|ชำระแล้ว|ส่งสำเร็จ|ปกติ)/.test(t)?'ok':/^(รอ|กำลังผลิต|จัดส่ง$)/.test(t)?'warn':/^(กำลัง|เปิดจอง|เปิด$|ทำงาน)/.test(t)?'info':'';
ui.status=t=>t==='โพสต์ใหม่'?'':`<span class="st ${ui.tone(t)}">${t}</span>`;
ui.rank=r=>`<span class="rank ${r}">◆ ${r}</span>`;
ui.panel=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`;
ui.stats=items=>`<div class="grid">${items.map(([k,v])=>`<div class="card"><p class="muted">${k}</p><h2>${v}</h2></div>`).join('')}</div>`;
ui.table=([head,...rows])=>`<div class="scroll"><table><tr>${head.map(c=>`<th>${c}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${ui.tone(c)?ui.status(c):c}</td>`).join('')}</tr>`).join('')}</table></div>`;
ui.stepper=rows=>`<ol class="stepper">${rows.map(([name,s],i)=>`<li class="${ui.tone(s)==='warn'?'':ui.tone(s)}" data-i="${i+1}"><b>${name}</b>${ui.status(s)}</li>`).join('')}</ol>`;
ui.form=(fields,button)=>`<div class="form">${fields.map(f=>`<label>${f}<input ${/ไฟล์|ภาพ/.test(f)?'type="file"':''}></label>`).join('')}<button class="btn${/ขอคืนเงิน/.test(button)?' danger':''}">${button}</button></div>`;
// ข้อความจากผู้ใช้ต้องผ่าน esc ก่อนใส่ใน HTML
ui.esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
ui.baht=n=>'฿'+n.toLocaleString('en-US');
ui.options=(list,first)=>(first?`<option value="">${first}</option>`:'')+list.map(o=>{const[v,t]=[].concat(o);return`<option value="${ui.esc(v)}">${ui.esc(t??v)}</option>`}).join('');
// แถบยอดจอง: ต่ำกว่า 80% ฟ้า, 80–99% อำพัน, 100% เขียว
ui.meter=({paid,goal})=>{
  const p=Math.min(100,Math.floor(paid/goal*100)),[cls,st]=p>=100?['done','<span class="st ok">✓ ครบเป้า</span>']:p>=80?['near','<span class="st warn">◷ ใกล้ครบเป้า</span>']:['','<span class="st info">● กำลังรวมยอด</span>'];
  return`<div class="meter ${cls}"><div class="row"><b>${p}%<small>ของเป้า</small></b>${st}</div><div class="bar" style="--p:${p}%" role="progressbar" aria-label="ความคืบหน้ายอดจอง" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"></div></div>`;
};
// แจ้งผลการกระทำที่มุมจอ
ui.toast=text=>{
  let el=$('.toast');if(!el){document.body.insertAdjacentHTML('beforeend','<div class="toast" role="status"></div>');el=$('.toast')}
  el.textContent=text;el.classList.add('show');clearTimeout(ui.toastTimer);ui.toastTimer=setTimeout(()=>el.classList.remove('show'),3500);
};

// ส่วนแสดงผลงานที่ใช้ซ้ำในหน้าแรก ค้นหา ฟีด สินค้า และโปรไฟล์
App.work=id=>App.data.works.find(w=>w.id===id);
App.publicWorks=()=>App.data.works.filter(w=>!w.pending);
ui.workArt=w=>w.img?`<svg viewBox="0 0 400 300" role="img" aria-label="${ui.esc(w.name)}"><image href="${w.img}" width="400" height="300" preserveAspectRatio="xMidYMid slice"/></svg>`:ui.art(w.art,ui.esc(w.name));
ui.designerLink=n=>`<a href="#profile/${encodeURIComponent(n)}">${n}</a>`;
ui.likeBtn=w=>`<button data-action="like" data-id="${w.id}" aria-label="ถูกใจ" aria-pressed="${!!w.liked}">♥ ${w.like}</button>`;
ui.wantBtn=(w,cls='')=>`<button class="btn ${cls}" data-action="want" data-id="${w.id}" aria-pressed="${!!w.wanted}">สนใจซื้อ ${w.want}</button>`;
ui.followBtn=(n,cls='')=>{const on=App.data.designers[n].followed;return`<button class="${cls}" data-action="follow" data-v="${n}" aria-pressed="${!!on}">${on?'กำลังติดตาม':'ติดตาม'}</button>`};
ui.campaignCard=w=>`<a class="card" href="#product/${w.id}"><div class="thumb">${ui.workArt(w)}</div><h3>${ui.esc(w.name)}</h3><p class="muted">โดย ${w.by}</p>${ui.meter(w)}<div class="row"><span>จองแล้ว ${w.paid}/${w.goal}</span><b>${ui.baht(w.price)}</b></div></a>`;
App.live.campaigns=()=>App.publicWorks().filter(w=>w.status==='เปิดจอง').map(ui.campaignCard).join('');
App.live.hero=()=>{const w=App.work('cat-pilot');return`<div class="thumb">${ui.workArt(w)}</div><h3>${w.name}</h3>${ui.meter(w)}<p>${w.paid<w.goal?`อีก ${w.goal-w.paid} ชิ้นจะเริ่มผลิต`:'ครบเป้าแล้ว'}</p>`};
// หนึ่งบัญชีกดได้หนึ่งครั้งต่อผลงาน และทุกปุ่มของผลงานเดียวกันแสดงค่าตรงกัน
{const press=(flag,count,action,text)=>b=>{
  const w=App.work(b.dataset.id);w[flag]=!w[flag];w[count]+=w[flag]?1:-1;
  $$(`[data-action=${action}][data-id="${w.id}"]`).forEach(x=>{x.setAttribute('aria-pressed',w[flag]);x.textContent=text+w[count]});
  $$(`[data-count="${count}-${w.id}"]`).forEach(x=>x.textContent=w[count]);
};
App.actions.like=press('liked','like','like','♥ ');
App.actions.want=press('wanted','want','want','สนใจซื้อ ')}
App.actions.follow=b=>{
  const n=b.dataset.v,d=App.data.designers[n];d.followed=!d.followed;d.followers+=d.followed?1:-1;
  $$('[data-action=follow]').filter(x=>x.dataset.v===n).forEach(x=>{x.setAttribute('aria-pressed',d.followed);x.textContent=d.followed?'กำลังติดตาม':'ติดตาม'});
  $$('[data-followers]').filter(x=>x.dataset.followers===n).forEach(x=>x.textContent=d.followers);
};
// สนใจซื้อใช้ก่อนเปิดจองเท่านั้น
App.canWant=w=>['แนวคิด','วัดความสนใจ','หาร้านผลิต'].includes(w.status);

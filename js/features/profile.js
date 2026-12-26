App.initProfile=()=>{
  const {ui,data:{designers,categories,cups,ranks}}=App,view=App.view('profile','');
  const progress=p=>`<div class="meter"><div class="row"><b>${p}%<small>สู่แรงค์ถัดไป</small></b></div><div class="bar" style="--p:${p}%" role="progressbar" aria-label="ความคืบหน้าสู่แรงค์ถัดไป" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"></div></div>`;
  const nextRank=d=>{
    const next=ranks[ranks.findIndex(r=>r[0]===d.rank)+1];
    return next?`<p>สู่ ${next[0]}: แคมเปญสำเร็จ ${d.done} จาก ${next[2]}</p>${progress(Math.min(100,Math.floor(d.done/next[2]*100)))}`:'<p>อยู่แรงค์สูงสุดแล้ว</p>';
  };
  App.routes.profile=param=>{
    const name=param||'Mali Studio',d=designers[name];
    if(!d){view.innerHTML=ui.panel('ไม่พบดีไซเนอร์นี้','<a class="btn" href="#feed">กลับไปที่ฟีด</a>');return}
    const works=[...App.publicWorks().filter(w=>w.by===name),...d.past.map(([art,n,cat])=>({art,name:n,cat}))];
    const avg=d.reviews.length?(d.reviews.reduce((s,r)=>s+r.score,0)/d.reviews.length).toFixed(1):null;
    const partners=d.partners.filter(p=>p.confirmed);
    const count=c=>c===categories[0]?works.length:works.filter(w=>w.cat===c).length;
    const work=w=>{const inner=`${ui.workArt(w)}<strong>${ui.esc(w.name)}</strong><br><small class="muted">${w.cat}</small> ${w.status?ui.status(w.status):''}`;return w.id?`<a class="work" data-cat="${w.cat}" href="#product/${w.id}">${inner}</a>`:`<div class="work" data-cat="${w.cat}">${inner}</div>`};
    view.innerHTML=`<section class="panel"><div class="profile-head"><span class="ava">${name[0]}</span><div><h2>${name} ${ui.rank(d.rank)}</h2><p class="muted">${d.bio} · ผู้ติดตาม <span data-followers="${name}">${d.followers}</span> · ${avg?`รีวิวเฉลี่ย ${avg}`:'ยังไม่มีรีวิว'}</p></div>${ui.followBtn(name,'btn')}</div>
      ${nextRank(d)}${ui.table([['แรงค์','เกณฑ์ (ข้อเสนอ ปรับได้)'],...ranks.map(r=>[r[0],r[1]])])}</section>`+
      ui.panel('ผลงาน',`<div class="filters">${categories.map((c,i)=>`<button class="${i?'':'on'}" data-action="portfolio" data-v="${c}">${c} (${count(c)})</button>`).join('')}</div><div class="works">${works.map(work).join('')}</div>`)+
      ui.panel(`รีวิวจากผู้ซื้อ (${d.reviews.length})`,d.reviews.map(r=>`<div class="comment"><p><b>${ui.esc(r.by)}</b> <span class="stars" aria-hidden="true">★</span> ${r.score}/5 <span class="muted">${ui.esc(r.work)}</span><br>${ui.esc(r.text)}</p></div>`).join('')||'<p class="muted">รีวิวจะขึ้นหลังส่งมอบงานแล้ว</p>')+
      ui.panel('ร้านที่เคยร่วมงาน',partners.length?ui.table([['ร้าน','โปรเจกต์','สถานะ'],...partners.map(p=>[p.shop,p.projects+'','ยืนยันแล้ว'])]):'<p class="muted">ยังไม่มีร้านที่ยืนยันการร่วมงาน</p>')+
      ui.panel('ถ้วยรางวัล',`<p class="muted">ได้แล้ว ${d.cups.length} จาก ${cups.length} ถ้วย ถ้วยสีจางคือยังไม่ปลดล็อก</p>${ui.cups(d.cups)}`);
  };
  App.actions.portfolio=b=>{$$('[data-action=portfolio]',view).forEach(x=>x.classList.toggle('on',x===b));$$('.work',view).forEach(w=>w.hidden=b.dataset.v!==categories[0]&&w.dataset.cat!==b.dataset.v)};
};

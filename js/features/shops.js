App.initShops=()=>{
  const {ui,data:{shops}}=App;
  // คะแนนถ่วงน้ำหนัก กันร้านรีวิวน้อยแซงร้านที่มีประวัติยาว
  const weighted=s=>s.reviews?(s.score*s.reviews+4.5*10)/(s.reviews+10):0;
  const sorts=[s=>s.jobs,weighted,s=>-s.days];
  const stars=s=>s.reviews?`<span class="stars" aria-hidden="true">${'★'.repeat(Math.round(s.score))}${'☆'.repeat(5-Math.round(s.score))}</span> <b>${s.score.toFixed(1)}</b> <span class="muted">(${s.reviews} รีวิว)</span>`:'<span class="chip">ร้านใหม่ ยังไม่มีรีวิว</span>';
  const view=App.view('makers',`<section><h1>ร้านผลิต</h1><p class="muted">คะแนนมาจากงานที่ส่งมอบแล้วเท่านั้น (ข้อมูลตัวอย่าง)</p>
    <div class="toolbar"><div class="tabs">${['ทั้งหมด','Resin','FDM'].map((t,i)=>`<button data-action="shopType" data-v="${t}" aria-pressed="${!i}">${t}</button>`).join('')}</div><select id="shop-sort" aria-label="เรียงร้าน"><option>ยอดนิยม</option><option>คะแนนสูงสุด</option><option>ผลิตเร็วสุด</option></select></div>
    <div class="shops"></div></section>`+ui.panel('เปิดร้านกับเรา','<p>รับงานที่มียอดจองแล้ว มีหน้าร้านและคะแนนรีวิวของตัวเอง</p>'+ui.form(['ชื่อร้าน','ประเภทเครื่อง','วัสดุ'],'สมัครเป็นร้านผลิต')));
  let type='ทั้งหมด';
  const draw=()=>{const key=sorts[$('#shop-sort').selectedIndex];
    $('.shops',view).innerHTML=shops.filter(s=>type==='ทั้งหมด'||s.type===type).sort((a,b)=>key(b)-key(a)).map(s=>`<article class="card shop"><div class="row"><h3>${s.name}</h3><span class="chip">${s.type}</span></div><div>${stars(s)}</div><p class="muted">${s.material}<br>งานสำเร็จ ${s.jobs} งาน · ผลิตประมาณ ${s.days} วัน</p><p class="links"><a href="#chat">ขอใบเสนอราคา</a></p></article>`).join('')};
  App.actions.shopType=b=>{type=b.dataset.v;$$('[data-action=shopType]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()};
  $('#shop-sort').onchange=draw;App.routes.makers=draw;
};

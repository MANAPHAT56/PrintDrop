App.initFeed=()=>{
  const {ui,data:{designers,categories,statuses}}=App;
  const link=w=>`href="#product/${w.id}"`;
  const card=w=>`<article class="post">
    <header class="post-head"><span class="ava">${w.by[0]}</span><div class="post-author">${ui.designerLink(w.by)}<small>${ui.rank(designers[w.by].rank)}</small></div>${ui.followBtn(w.by)}</header>
    <a class="post-media" ${link(w)}>${ui.workArt(w)}</a>
    <div class="post-body"><div><h3>${ui.esc(w.name)}</h3><p class="muted">${ui.status(w.status)} ${w.cat}</p></div>
      <div class="post-actions">${ui.likeBtn(w)}<a href="#comments/${w.id}">ความคิดเห็น</a><a href="#share/${w.id}">แชร์</a><a class="report" href="#report/${w.id}">รายงาน</a></div>
      ${w.status==='เปิดจอง'?`<a class="btn post-cta" href="#checkout/${w.id}">จอง ${ui.baht(w.price)}</a>`:App.canWant(w)?ui.wantBtn(w,'post-cta'):`<a class="btn alt post-cta" ${link(w)}>ดูผลงาน</a>`}
    </div></article>`;
  const view=App.view('feed',`<div class="feed"><h1>ฟีดค้นพบผลงาน</h1>
    <p class="links"><a class="btn" href="#designer-2">โพสต์ผลงาน</a></p>
    <div class="section-head"><h2>🔥 กำลังมาแรง</h2><span class="muted">สัปดาห์นี้ (ตัวอย่าง)</span></div><div class="fire"></div>
    <div class="section-head"><h2>กำลังนิยม</h2><span class="muted">เรียงตามยอดไลค์</span></div><div class="popular"></div>
    <div class="section-head"><h2>ผลงานทั้งหมด</h2></div>
    <div class="toolbar"><div class="tabs">${categories.map((c,i)=>`<button data-action="feedCategory" data-v="${c}" aria-pressed="${!i}">${c}</button>`).join('')}</div>
      <div><select id="feed-status" aria-label="สถานะ">${ui.options(statuses,'ทุกสถานะ')}</select> <select id="feed-sort" aria-label="เรียงตาม">${ui.options([['hot','กำลังมาแรง'],['like','ยอดนิยม'],['want','สนใจซื้อมากสุด'],['date','ล่าสุด']])}</select></div></div>
    <div class="posts"></div><p class="panel" id="feed-empty" hidden>ไม่มีผลงานตามตัวกรองนี้</p></div>`);
  const sorted=key=>App.publicWorks().sort((a,b)=>b[key]-a[key]);
  let category=categories[0];
  const drawPosts=()=>{
    const status=$('#feed-status').value;
    const list=sorted($('#feed-sort').value).filter(w=>(category===categories[0]||w.cat===category)&&(!status||w.status===status));
    $('.posts',view).innerHTML=list.map(card).join('');$('#feed-empty').hidden=list.length>0;
  };
  App.routes.feed=()=>{
    $('.fire',view).innerHTML=sorted('hot').slice(0,3).map((w,i)=>`<a class="tile" ${link(w)}>${ui.workArt(w)}<span class="no">อันดับ ${i+1}</span><span class="cap"><b>${ui.esc(w.name)}</b><br><small>${w.by} · สนใจ ${w.want}</small></span></a>`).join('');
    $('.popular',view).innerHTML=sorted('like').slice(0,3).map((w,i)=>`<a ${link(w)}>${ui.workArt(w)}<b>${i+1}</b><strong>${ui.esc(w.name)}</strong><br><small class="muted">${w.by} · ♥ ${w.like}</small></a>`).join('');
    drawPosts();
  };
  App.actions.feedCategory=b=>{category=b.dataset.v;$$('[data-action=feedCategory]').forEach(x=>x.setAttribute('aria-pressed',x===b));drawPosts()};
  $('#feed-status').onchange=$('#feed-sort').onchange=drawPosts;
};

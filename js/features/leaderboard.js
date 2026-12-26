App.initLeaderboard=()=>{
  const {ui,data:{designers}}=App;
  App.view('board',`<section><h1>Leaderboard ดีไซเนอร์</h1><p class="muted">จัดอันดับจากยอดจองที่จ่ายเงินจริง ไม่นับ Like (ข้อมูลตัวอย่าง)</p><div class="tabs"><button data-action="board" data-v="month">เดือนนี้</button><button data-action="board" data-v="all">ตลอดกาล</button></div><div id="board-body"></div></section>`);
  const draw=period=>{
    const list=Object.entries(designers).sort((a,b)=>b[1][period]-a[1][period]);
    $('#board-body').innerHTML=`<div class="podium">${list.slice(0,3).map(([n,d],i)=>`<a class="p${i+1}" href="#profile/${encodeURIComponent(n)}"><span class="ava">${n[0]}</span>อันดับ ${i+1}<br><b>${n}</b><br>${ui.rank(d.rank)}<strong>${d[period]}</strong><small>ชิ้นที่จ่ายจอง</small></a>`).join('')}</div><div class="panel">${ui.table([['อันดับ','ดีไซเนอร์','แรงค์','ชิ้นที่จ่ายจอง'],...list.map(([n,d],i)=>[i+1+'',n,ui.rank(d.rank),d[period]+''])])}</div>`;
    $$('[data-action=board]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===period));
  };
  App.actions.board=b=>draw(b.dataset.v);draw('month');
};

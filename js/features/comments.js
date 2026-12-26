// ความคิดเห็นในโพสต์ และการรายงานโพสต์หรือความคิดเห็น
App.initComments=()=>{
  const {ui,data}=App;
  ui.comments=w=>{
    const list=data.comments.filter(c=>c.work===w.id);
    return`<div class="comments">${list.map(c=>`<div class="comment"><p><b>${ui.esc(c.by)}</b><br>${ui.esc(c.text)}</p>${c.by===data.me.buyer?`<button data-action="deleteComment" data-i="${data.comments.indexOf(c)}">ลบ</button>`:c.reported?ui.status('รอตรวจ'):`<button class="danger" data-action="reportComment" data-i="${data.comments.indexOf(c)}">รายงาน</button>`}</div>`).join('')||'<p class="muted">ยังไม่มีความคิดเห็น</p>'}</div>
      <form class="form" data-submit="comment"><input type="hidden" name="work" value="${w.id}"><label>ความคิดเห็น<input name="text" required maxlength="300"></label><button class="btn">โพสต์</button></form>`;
  };
  const view=App.view('comments',''),report=App.view('report','');
  App.routes.comments=id=>{const w=App.work(id||'cat-pilot');view.innerHTML=w&&!w.pending?ui.panel(`ความคิดเห็น: ${ui.esc(w.name)}`,`<p class="links"><a href="#product/${w.id}">ดูผลงาน</a></p>${ui.comments(w)}`):ui.panel('ไม่พบผลงานนี้','')};
  App.routes.report=id=>{
    const w=App.work(id||'cat-pilot');
    report.innerHTML=w?ui.panel(`รายงานโพสต์: ${ui.esc(w.name)}`,w.reported?`<p>${ui.status('รอตรวจ')} ทีมงานได้รับรายงานของคุณแล้ว</p>`:`<form class="form" data-submit="report"><input type="hidden" name="work" value="${w.id}"><label>ประเภท<select name="type" required>${ui.options(data.reportTypes,'เลือกประเภท')}</select></label><label>รายละเอียด<input name="text" maxlength="300"></label><button class="btn danger">ส่งรายงาน</button></form>`):ui.panel('ไม่พบผลงานนี้','');
  };
  App.submits.comment=d=>{const text=d.get('text').trim();if(!text)return ui.toast('พิมพ์ความคิดเห็นก่อนโพสต์');data.comments.push({work:d.get('work'),by:data.me.buyer,text});App.refresh();ui.toast('โพสต์ความคิดเห็นแล้ว')};
  App.submits.report=d=>{App.work(d.get('work')).reported=d.get('type');App.refresh()};
  App.actions.deleteComment=b=>{data.comments.splice(b.dataset.i,1);App.refresh();ui.toast('ลบความคิดเห็นแล้ว')};
  App.actions.reportComment=b=>{data.comments[b.dataset.i].reported=true;App.refresh();ui.toast('ส่งรายงานความคิดเห็นแล้ว')};
};

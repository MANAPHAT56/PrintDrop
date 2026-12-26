App.initDashboards=()=>{
  const {ui}=App;
  // คั่นคอลัมน์ด้วย , แต่ไม่ตัดหลักพัน เช่น ฿12,000
  const cells=s=>s.split(/(?<!\d),|,(?!\d{3}(?!\d))/);
  const render=spec=>{
    const type=spec[0],body=spec.slice(2);
    if(type==='s')return ui.stats(cells(body).map(x=>x.split('=')));
    if(type==='f'){const[f,b]=body.split('!');return ui.form(f.split(','),b)}
    if(type==='x')return`<div data-live="${body}"></div>`;
    const rows=body.split(';').map(cells);
    return rows[0][0]==='ขั้นตอน'?ui.stepper(rows.slice(1)):ui.table(rows);
  };
  for(const[role,[title,list]]of Object.entries(App.data.dashboards)){
    const items=list.split('\n').map(l=>l.split('|'));
    items.forEach(([name,spec],i)=>App.view(`${role}-${i}`,`<div class="dash"><nav class="side">${items.map(([n],j)=>`<a class="${i===j?'on':''}" href="#${role}-${j}">${n}</a>`).join('')}</nav><div class="panel"><p class="muted">${title} Dashboard</p><h2>${name}</h2>${render(spec)}</div></div>`));
  }
};

// namespace กลาง: ใช้ script ธรรมดาเพื่อให้เปิดจากไฟล์ได้โดยไม่ต้องมี server
// routes[id](param) วาดหน้าเมื่อเข้า #id/param · live[name]() คืน HTML ให้ [data-live=name] · submits[name](data,form,ปุ่ม) รับฟอร์ม
const App={data:{},ui:{},actions:{},routes:{},live:{},submits:{}};
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
// ลงทะเบียนหน้าจอ แล้วคืน element เพื่อให้ feature ผูก event ต่อได้
App.view=(id,html)=>{$('main').insertAdjacentHTML('beforeend',`<div class="view" id="v-${id}" hidden>${html}</div>`);return $('#v-'+id)};

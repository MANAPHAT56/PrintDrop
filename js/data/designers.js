// month, all = จำนวนชิ้นที่จ่ายจองจริง · done = แคมเปญสำเร็จ · cups = ลำดับถ้วยที่ได้ใน App.data.cups
// partners แสดงบนโปรไฟล์เฉพาะร้านที่ confirmed · past = ผลงานเก่าก่อนมีฟีด [ภาพ, ชื่อ, หมวด]
App.data.designers={
 'Mali Studio':{rank:'Gold',month:105,all:560,bio:'ฟิกเกอร์ออริจินัล',followers:860,done:3,cups:[2,3,4],
  partners:[{shop:'LayerLab',projects:3,confirmed:true},{shop:'PrintHouse',projects:1,confirmed:false}],
  reviews:[{by:'Beam',score:5,text:'สีตรงตามภาพ แพ็กมาแน่นหนา',work:'แมวนักสำรวจ'},{by:'Ploy',score:4.6,text:'งานละเอียด รอนานกว่าที่คิดเล็กน้อย',work:'แมวนักสำรวจ'}],
  past:[['giant','ยักษ์เฝ้าเหรียญ','ของสะสม'],['cat','แมวนักสำรวจ','ของสะสม'],['whale','ถาดวาฬ','ของตั้งโต๊ะ']]},
 'Ton Forge':{rank:'Platinum',month:88,all:1240,bio:'หุ่นและผู้พิทักษ์สายคลาสสิก',followers:2310,done:11,cups:[1,2,3,4],
  partners:[{shop:'PrintHouse',projects:6,confirmed:true}],reviews:[{by:'Krit',score:5,text:'แข็งแรง ตั้งชั้นหนังสือได้จริง',work:'ผู้พิทักษ์ชั้นหนังสือ'}],past:[]},
 'Nim.3D':{rank:'Silver',month:55,all:180,bio:'ของตั้งโต๊ะจากท้องทะเล',followers:410,done:1,cups:[2],
  partners:[{shop:'LayerLab',projects:1,confirmed:false}],reviews:[],past:[]},
 'Fah Craft':{rank:'Bronze',month:12,all:12,bio:'ตัวละครจากป่าและสวน',followers:95,done:0,cups:[],partners:[],reviews:[],past:[]}};
App.data.cups=[['คนชอบเยอะ','ไลค์เกิน 2,000','♥'],['ขวัญใจผู้ติดตาม','ผู้ติดตามเกิน 1,000','★'],['จองครบเป้า','แคมเปญแรกถึงเป้า','✓'],['ขายดี','จองสะสมเกิน 500 ชิ้น','▲'],['ส่งของได้จริง','ส่งครบ 3 แคมเปญ','■']];
// เกณฑ์แรงค์เป็นข้อเสนอจาก IDEA.md [แรงค์, คำอธิบาย, แคมเปญสำเร็จขั้นต่ำ]
App.data.ranks=[['Bronze','เริ่มโพสต์ผลงาน',0],['Silver','สำเร็จ 1 แคมเปญ',1],['Gold','สำเร็จ 3 แคมเปญและส่งครบ',3],['Platinum','สำเร็จ 10 แคมเปญและจ่ายจองสะสม 1000 ชิ้น',10]];

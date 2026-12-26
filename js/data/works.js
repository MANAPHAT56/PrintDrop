// ผลงานทั้งหมด (แหล่งเดียว) ยอด like / want / shares / paid แยกกันเสมอ
// paid = ชิ้นที่ชำระเงินสำเร็จ · pending = รอทีมตรวจ ยังไม่ขึ้นฟีด · price, goal, shop มีเมื่อเปิดจองแล้ว
App.data.works=[
 {id:'cat-pilot',art:'cat',name:'นักบินแมวฟ้า',by:'Mali Studio',status:'เปิดจอง',cat:'ฟิกเกอร์',like:320,want:90,shares:45,hot:98,date:3,price:890,goal:50,paid:41,closes:'30 ธ.ค.',shop:'LayerLab',detail:'เรซิน สูง 12 ซม. ผลิตประมาณ 30 วันหลังปิดจอง',conversion:'ตัวอย่าง 30%'},
 {id:'whale-sleep',art:'whale',name:'วาฬหลับบนโต๊ะ',by:'Nim.3D',status:'วัดความสนใจ',cat:'ของตั้งโต๊ะ',like:214,want:58,shares:22,hot:91,date:5},
 {id:'giant-home',art:'giant',name:'ยักษ์จิ๋วเฝ้าบ้าน',by:'Ton Forge',status:'หาร้านผลิต',cat:'ของสะสม',like:176,want:41,shares:18,hot:77,date:4},
 {id:'sprout-bot',art:'sprout',name:'หุ่นต้นกล้า',by:'Fah Craft',status:'แนวคิด',cat:'ฟิกเกอร์',like:98,want:23,shares:6,hot:85,date:6},
 {id:'whale-stand',art:'whale',name:'ที่วางมือถือวาฬ',by:'Nim.3D',status:'กำลังผลิต',cat:'ของตั้งโต๊ะ',like:150,want:37,shares:15,hot:52,date:2,price:590,goal:40,paid:44,closes:'10 ธ.ค.',shop:'LayerLab'},
 {id:'shelf-guard',art:'giant',name:'ผู้พิทักษ์ชั้นหนังสือ',by:'Ton Forge',status:'ส่งสำเร็จ',cat:'ของสะสม',like:402,want:66,shares:51,hot:40,date:1,price:990,goal:30,paid:36,closes:'1 พ.ย.',shop:'PrintHouse'},
 {id:'old-guard',art:'giant',name:'หุ่นยามเมืองเก่า',by:'Ton Forge',status:'เปิดจอง',cat:'ของสะสม',like:132,want:35,shares:12,hot:70,date:0,price:1290,goal:40,paid:28,closes:'8 ม.ค.',shop:'PrintHouse'},
 {id:'desk-dragon',art:'blank',name:'มังกรตั้งโต๊ะ',by:'Nim.3D',status:'เปิดจอง',cat:'ของตั้งโต๊ะ',like:190,want:49,shares:20,hot:74,date:-1,price:750,goal:60,paid:55,closes:'5 ม.ค.',shop:'LayerLab'},
 {id:'mushroom-girl',art:'blank',name:'เด็กหญิงกับเห็ด',by:'Fah Craft',status:'เปิดจอง',cat:'ฟิกเกอร์',like:87,want:19,shares:5,hot:45,date:-2,price:690,goal:30,paid:12,closes:'12 ม.ค.',shop:'PrintHouse'},
 {id:'sprout-kid',art:'sprout',name:'เด็กต้นกล้า',by:'Mali Studio',status:'หาร้านผลิต',cat:'ฟิกเกอร์',like:76,want:28,shares:7,hot:48,date:-3},
 {id:'whale-lamp',art:'whale',name:'โคมไฟวาฬ',by:'Nim.3D',status:'แนวคิด',cat:'ของตั้งโต๊ะ',like:0,want:0,shares:0,hot:0,date:7,pending:true}];
App.data.categories=['ทั้งหมด','ฟิกเกอร์','ของสะสม','ของตั้งโต๊ะ'];
App.data.statuses=['แนวคิด','วัดความสนใจ','หาร้านผลิต','เปิดจอง','กำลังผลิต','จัดส่ง','ส่งสำเร็จ','คืนเงิน','ยกเลิก'];

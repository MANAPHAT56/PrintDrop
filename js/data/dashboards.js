// ข้อมูล Dashboard หนึ่งบรรทัดต่อหนึ่งเมนู: ชื่อ|ชนิด:ข้อมูล
// s = การ์ดตัวเลข (ชื่อ=ค่า)  t = ตาราง (แถวคั่นด้วย ;)  f = ฟอร์ม (ช่อง!ปุ่ม)  x = ส่วนที่ทำงานจริงจาก App.live
App.data.dashboards={
designer:['Designer',`Overview|s:ยอดขาย=124,ยอดจอง=41,ผู้ติดตาม=860,รายได้=฿36,490
My Designs|x:myDesigns
Create Design|x:createDesign
Manufacturing Offers|t:ร้าน,ต้นทุน,MOQ,ระยะเวลา,เงื่อนไข;LayerLab,฿420,50,30 วัน,มัดจำ 50%;PrintHouse,฿465,30,21 วัน,ชำระเต็ม
Campaigns|x:openCampaign
Orders|t:เลขที่,สินค้า,สถานะ;PD-1042,นักบินแมวฟ้า,ชำระแล้ว
Revenue|t:วันที่,รายการ,จำนวน;1 ธ.ค.,ถอนเงิน,฿12,000
Followers|t:ชื่อ,ติดตามเมื่อ;Ploy,วันนี้
Achievements|s:ถ้วยรางวัล=แคมเปญแรกสำเร็จ
Advertisement|f:แคมเปญ,งบโฆษณา,จำนวนวัน!ซื้อโฆษณา`],
maker:['Manufacturer',`Overview|s:งานที่ได้รับ=8,รายได้=฿58,200
Incoming Requests|t:ผลงาน,จำนวน,NDA;มังกรตั้งโต๊ะ,60,เซ็นแล้ว
Submit Quotation|f:ต้นทุนต่อชิ้น,MOQ,ระยะเวลาผลิต,เงื่อนไข!ส่งใบเสนอราคา
Active Orders|t:งาน,จำนวน,กำหนดส่ง;นักบินแมวฟ้า,50,30 ม.ค.
Production Status|x:production
Shipping|f:เลขคำสั่งซื้อ,บริษัทขนส่ง,เลขพัสดุ!บันทึกการจัดส่ง
Portfolio|f:ชื่อผลงาน,ภาพผลงาน!เพิ่มผลงาน
Reviews|t:คะแนน,ความเห็น;5/5,งานละเอียด
Revenue|t:งาน,จำนวนเงิน;PD-Job 12,฿21,000
Advertisement|f:แพ็กเกจ,งบ!ซื้อบริการยิงแอด`],
buyer:['Buyer',`My Orders|x:myOrders
Order Tracking|x:orderTracking
Wishlist|t:สินค้า,ราคา;มังกรตั้งโต๊ะ,฿750
Following|x:following
Notifications|t:แจ้งเตือน,เวลา;แคมเปญใกล้ครบเป้า,วันนี้
Refund Requests|x:refundForm
Reviews|x:reviewForms
Profile & Address|f:ชื่อ,โทรศัพท์,ที่อยู่!บันทึก`],
admin:['Admin',`Overview|s:แคมเปญเปิด=5,ร้านผลิต=2,ยอดจอง=136
User Management|t:ผู้ใช้,บทบาท,สถานะ;Ploy,Buyer,ปกติ
Designer Verification|t:ดีไซเนอร์,สถานะ;Ton Forge,รอตรวจ
Manufacturer Verification|t:ร้าน,สถานะ,NDA;LayerLab,ยืนยันแล้ว,เซ็นแล้ว
Design Moderation|x:moderation
Campaign Management|x:campaignAdmin
Orders & Transactions|t:ธุรกรรม,ยอด,สถานะ;TX-881,฿890,สำเร็จ
Refund & Disputes|x:refundAdmin
Revenue Management|f:ค่าธรรมเนียมแพลตฟอร์ม (%)!บันทึก
Advertisement Management|t:โฆษณา,งบ,สถานะ;มังกรตั้งโต๊ะ,฿1,500,ทำงาน
Reports & Analytics|s:ยอดขายเดือนนี้=฿112,000,แคมเปญสำเร็จ=4`]};
const add2=(r,s)=>App.data.dashboards[r][1]+='\n'+s;
add2('designer',`Interest Stats|x:interest
Revenue Split|t:รายการ (ตัวอย่างสมมติ),บาท;ยอดขาย 100 ชิ้น,59000;ต้นทุนผลิต,25000;ดีไซเนอร์ 10%,5900;แพลตฟอร์ม 15%,8850;ร้านก่อนค่าอื่น,19250
Sample Check|f:ภาพถ่ายตัวอย่างจริง,ต้นทุนยืนยันแล้ว,ข้อมูลลิขสิทธิ์หรือสิทธิบัตร (ถ้ามี)!ยืนยันก่อนเปิดจอง
Ad Approval & Report|f:ช่องทาง (Facebook / IG / TikTok / LINE),งบ,ระยะเวลา,ยอมรับการแบ่งค่าแอดคนละครึ่ง!อนุมัติชิ้นโฆษณา`);
add2('maker',`Collaboration|x:collaboration
Ad Cost Share|t:แคมเปญ,งบรวม,ส่วนของร้าน,สถานะ;นักบินแมวฟ้า,5000,2500,รอยอมรับ`);
add2('admin',`Content Reports|t:ประเภท,รายการ,การจัดการ;สแปม,ความคิดเห็น #88,ซ่อนหรือลบ;ละเมิดลิขสิทธิ์,โพสต์ #12,รอตรวจ;แอบอ้างตัวตน,บัญชี #7,รอตรวจ
Trophy Control|t:บัญชี,ถ้วยรางวัล,เหตุผล;user_77,คนชอบเยอะ,ตรวจพบการปั๊มยอด`);

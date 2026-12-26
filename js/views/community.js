// หน้าจอเนื้อหาคงที่: ชุมชนและการแชร์

App.view('sharestats',`
<section class="panel"><h2>ผลการแชร์</h2>
<div class="scroll"><table><tbody><tr><th>ช่องทาง</th><th>คลิก</th><th>ผู้เข้าชม</th></tr>
<tr><td>LINE</td><td>120</td><td>96</td></tr>
<tr><td>Facebook</td><td>85</td><td>70</td></tr>
<tr><td>X</td><td>30</td><td>24</td></tr>
<tr><td>Instagram Story</td><td>64</td><td>51</td></tr></tbody></table></div></section>
`);

App.view('trophies',`
<section class="panel"><h2>ถ้วยรางวัล</h2>
<div class="scroll"><table><tbody><tr><th>ถ้วยรางวัล</th><th>เงื่อนไขเริ่มต้น</th></tr>
<tr><td>คนชอบเยอะ</td><td>ยอดไลค์เกิน 2000</td></tr>
<tr><td>ขวัญใจผู้ติดตาม</td><td>ผู้ติดตามเกิน 1000</td></tr>
<tr><td>จองครบเป้า</td><td>แคมเปญแรกถึงเป้า</td></tr>
<tr><td>ขายดี</td><td>จ่ายจองสะสมเกิน 500 ชิ้น</td></tr>
<tr><td>ส่งของได้จริง</td><td>สำเร็จ 3 แคมเปญและส่งครบ</td></tr></tbody></table></div><br><div data-slot="cups"></div></section>
`);

App.view('settings',`
<section class="panel"><h2>ตั้งค่าการแจ้งเตือน</h2>
<div class="scroll"><table><tbody><tr><th>เหตุการณ์</th><th>สถานะ</th></tr>
<tr><td>ดีไซเนอร์ที่ติดตามโพสต์ผลงานใหม่</td><td><span class="st info">เปิด</span></td></tr>
<tr><td>ดีไซเนอร์ที่ติดตามเปิดจอง</td><td><span class="st info">เปิด</span></td></tr></tbody></table></div><br><p><button>บันทึก</button></p></section>
`);

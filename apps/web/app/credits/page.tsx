import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'เครดิตภาพ' };
const photos = [
  ['cat', 'Laser Cat - MakerBot Replicator 2 v01', '9672622109'],
  ['frog', '3D printed blue treefrog', '8591721421'],
  ['monster', 'CreativeTools.se - PackshotCreator - 3D printed monster figure', '4325048685'],
  ['pumpkin', 'CreativeTools.se - PackshotCreator - ZPrinter - 3D printed pumpkin', '5169648903'],
];
const clothes = [
  ['tee', 'Ringflash Tshirt Blank Template โดย THOR', 'https://commons.wikimedia.org/wiki/File:Ringflash_Tshirt_Blank_Template_(3214240974).jpg', 'CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/', 'ย่อขนาด ขยายพื้นหลัง ตัดมุมใกล้ และเพิ่มลายหยดน้ำของ PrintDrop บนเสื้อ'],
  ['jean', 'Jean jacket โดย NikosLikomitros', 'https://commons.wikimedia.org/wiki/File:Jean_jacket.jpg', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/', 'ย่อขนาด'],
];
export default function Credits() {
  return (
    <>
      <h1 className="pt-4">เครดิตภาพ</h1>
      <p className="mb-6 text-gray">ภาพงานพิมพ์ 3D ถ่ายโดย Creative Tools ใช้ตามสัญญา <a className="link" href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a> ย่อขนาด ลบ metadata อาจถูกตัดขอบเมื่อแสดงผล และบางภาพ (แมวกับมอนสเตอร์) ตัดมุมใกล้แยกเป็นภาพเพิ่ม ภาพแมวสีชมพูและสีเขียวเปลี่ยนสีจากภาพเดิม เจ้าของภาพไม่ได้เกี่ยวข้องกับ PrintDrop วิดีโอตัวอย่างสร้างจากภาพแมว มอนสเตอร์ และเสื้อยืดในหน้านี้ โดยซูม เบลอพื้นหลัง และต่อเป็นคลิป</p>
      <ul className="grid gap-4 sm:grid-cols-2">{photos.map(([file, title, id]) => <li key={file} className="panel flex items-center gap-4"><img src={`/art/${file}.jpg`} alt="" className="size-20 rounded-field bg-line object-cover" /><a className="link min-w-0 wrap-anywhere" href={`https://www.flickr.com/photos/creative_tools/${id}/`}>{title}</a></li>)}</ul>
      <h2 className="mb-1 mt-8">ภาพเสื้อผ้า</h2>
      <p className="mb-4 text-gray">ภาพจาก Wikimedia Commons ลบ metadata แล้ว เจ้าของภาพไม่ได้เกี่ยวข้องกับ PrintDrop</p>
      <ul className="grid gap-4 sm:grid-cols-2">{clothes.map(([file, title, href, license, licenseUrl, note]) => <li key={file} className="panel flex items-center gap-4"><img src={`/art/${file}.jpg`} alt="" className="size-20 rounded-field bg-line object-cover" /><p className="min-w-0 wrap-anywhere"><a className="link" href={href}>{title}</a><br /><span className="text-sm text-gray"><a className="link" href={licenseUrl}>{license}</a> · {note}</span></p></li>)}</ul>
    </>
  );
}

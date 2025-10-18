// utils/seedCyberTerms.js
import { collection, doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebaseConfig";

const TERMS_2025 = [
  { term: "Deep Scam", term_th: "ดีปสแกม", meaning: "กลโกงที่ใช้ AI ปลอมเสียงหรือใบหน้าให้เหมือนคนจริง เพื่อหลอกให้โอนเงินหรือเชื่อข้อมูลเท็จ", category: "ภัยไซเบอร์" },
  { term: "Voice Clone", term_th: "ปลอมเสียง", meaning: "ใช้ AI เลียนเสียงคนรู้จักหรือเจ้าหน้าที่ โทรหลอกให้โอนเงินหรือยืนยัน OTP", category: "ภัยไซเบอร์" },
  { term: "OTP Hijack", term_th: "แย่งรหัส OTP", meaning: "ดัก OTP จาก SMS หรือมัลแวร์ เพื่อเข้าสู่ระบบธนาคารและยึดบัญชี", category: "ภัยไซเบอร์" },
  { term: "App Clone", term_th: "แอปปลอม", meaning: "แอปเลียนแบบของจริง หลอกให้ใส่รหัสหรือข้อมูลส่วนตัวเพื่อขโมยข้อมูล", category: "ภัยไซเบอร์" },
  { term: "QR Scam", term_th: "คิวอาร์หลอก", meaning: "QR ปลอมที่พาไปเว็บอันตรายหรือโอนเงินผิดบัญชี", category: "ภัยไซเบอร์" },
  { term: "Call Spoofing", term_th: "ปลอมเบอร์โทร", meaning: "ปลอมหมายเลขโทรศัพท์ให้เหมือนหน่วยงานจริงเพื่อหลอกให้เชื่อถือ", category: "คอลเซ็นเตอร์" },
  { term: "Investment Scam", term_th: "หลอกลงทุน", meaning: "อ้างผลตอบแทนสูง ใช้ข้อมูลปลอมชวนลงทุนในโครงการหลอกลวง", category: "คอลเซ็นเตอร์" },
  { term: "Smishing", term_th: "สมิชชิ่ง", meaning: "ส่ง SMS ปลอมแนบลิงก์อันตราย หลอกให้กรอกข้อมูลส่วนตัว", category: "ภัยไซเบอร์" },
  { term: "Phishing", term_th: "ฟิชชิ่ง", meaning: "หลอกขอข้อมูลผ่านอีเมลหรือเว็บไซต์ปลอม แอบอ้างเป็นธนาคารหรือองค์กรรัฐ", category: "ภัยไซเบอร์" },
  { term: "Malware", term_th: "มัลแวร์", meaning: "โปรแกรมที่แอบทำลายหรือขโมยข้อมูลโดยไม่ได้รับอนุญาต", category: "ภัยไซเบอร์" },
  { term: "Spyware", term_th: "สปายแวร์", meaning: "โปรแกรมแอบเก็บข้อมูลการใช้งาน เช่น รหัสผ่านหรือพฤติกรรมผู้ใช้", category: "ภัยไซเบอร์" },
  { term: "Ransomware", term_th: "แรนซัมแวร์", meaning: "มัลแวร์ล็อกไฟล์และเรียกค่าไถ่เพื่อปลดล็อกข้อมูล", category: "ภัยไซเบอร์" },
  { term: "Bank App Overlay", term_th: "หน้าทับแอปธนาคาร", meaning: "มัลแวร์ซ้อนทับหน้าจอแอปธนาคารเพื่อขโมยรหัสหรือธุรกรรม", category: "ภัยไซเบอร์" },
  { term: "SIM Swap", term_th: "สวอปซิม", meaning: "สวมเบอร์มือถือของเหยื่อเพื่อยึดบัญชีธนาคารและรับ OTP แทน", category: "คอลเซ็นเตอร์" },
  { term: "Job Scam", term_th: "งานปลอม", meaning: "หลอกรับสมัครงานออนไลน์ ให้โอนค่ามัดจำหรือค่าประกัน", category: "คอลเซ็นเตอร์" },
  { term: "Parcel Scam", term_th: "พัสดุปลอม", meaning: "แจ้งพัสดุตีกลับหรือค้างชำระ หลอกให้โอนเงินหรือกรอกข้อมูลบัตร", category: "คอลเซ็นเตอร์" },
  { term: "Fake Support", term_th: "ศูนย์ช่วยปลอม", meaning: "แอบอ้างเป็นฝ่ายบริการลูกค้า โทรหลอกให้ยืนยันข้อมูลหรือโอนเงิน", category: "คอลเซ็นเตอร์" },
  { term: "Screen Share Trap", term_th: "แชร์จอหลอก", meaning: "หลอกให้ติดตั้งแอปรีโมตหรือแชร์หน้าจอเพื่อขโมยข้อมูล", category: "คอลเซ็นเตอร์" },
  { term: "Fake Link", term_th: "ลิงก์ปลอม", meaning: "ลิงก์พาไปหน้าเว็บปลอม ทำให้ผู้ใช้กรอกข้อมูลหรือโหลดมัลแวร์", category: "ภัยไซเบอร์" },
  { term: "MFA Bombing", term_th: "ปั่นแจ้งเตือน MFA", meaning: "ส่งคำขอยืนยันตัวตนถี่ ๆ ให้เหยื่อเผลอกดยอมรับโดยไม่ตั้งใจ", category: "ภัยไซเบอร์" }
];

export async function seedCyberTerms() {
  const colRef = collection(db, "cyber_terms");
  let added = 0;
  for (const t of TERMS_2025) {
    const id = t.term.toLowerCase().replace(/\s+/g, "_");
    const docRef = doc(colRef, id);
    const existing = await getDoc(docRef);
    if (!existing.exists()) {
      await setDoc(docRef, { ...t, year: 2025, updatedAt: serverTimestamp() });
      added++;
    }
  }
  console.log(`✅ เพิ่มคำศัพท์ใหม่ ${added} รายการ (ถ้ามีอยู่แล้วจะไม่ซ้ำ)`);
}

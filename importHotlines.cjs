// importHotlines.js
const admin = require("firebase-admin");
const fs = require("fs");

// โหลด service account key
const serviceAccount = require("./serviceAccountKey.json");

// เริ่มต้น Firebase Admin SDK
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

// โหลดข้อมูลจากไฟล์ JSON
const data = JSON.parse(fs.readFileSync("./bankHotlines.withLogos.json", "utf8"));

async function uploadData() {
  for (const [id, docData] of Object.entries(data)) {
    await db.collection("bankHotlines").doc(id).set(docData);
    console.log(`✅ Uploaded: ${id}`);
  }
  console.log("🎉 Import complete!");
}

uploadData().catch(console.error);

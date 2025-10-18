// firebaseConfig.js
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDEpFiTS9QLllP8nZLiFUXBPI3Uf5ygboQ",
  authDomain: "chatbot-a5146.firebaseapp.com",
  projectId: "chatbot-a5146",
  storageBucket: "chatbot-a5146.appspot.com", // ← ใช้ .appspot.com
  messagingSenderId: "184240883321",
  appId: "1:184240883321:web:1c1ddb718145e413a136a8",
  measurementId: "G-NLZD0YDVM6",
};

// ป้องกัน duplicate-app (สำคัญมากกับ Expo/Fast Refresh)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app);

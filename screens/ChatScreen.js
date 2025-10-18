// screens/ChatScreen.js
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  TouchableOpacity,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

/* ===== Gemini API ===== */
const GEMINI_API_KEY = "AIzaSyBoyyWc08vHy4xLYWmyfeHyUUlhaJLrnig";
const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

/* ===== Prompt ===== */
function buildPrompt(userText) {
  const instruction =
    "คุณเป็นผู้ช่วยที่ตอบกระชับ สุภาพ และให้ข้อมูลที่เป็นประโยชน์. " +
    "หากผู้ใช้ถามถึงรายการหรือคำอธิบายละเอียด ให้ตอบครบถ้วนตามข้อมูลที่คุณมี " +
    "และตอบเฉพาะสิ่งที่ผู้ใช้ถามเท่านั้น. ตอบเป็นภาษาไทย.";
  const listInstruction =
    "หากคำถามมีคำว่า 'ประเภท', 'กี่แบบ', 'ขั้นตอน', หรือ 'รายการ' ให้ตอบเป็น 1. 2. 3.";
  const q = (userText || "").trim() || "สรุปรายละเอียดสำคัญในภาพให้สั้นมาก";
  return `${instruction} ${listInstruction}\n\nคำถาม/คำสั่ง: ${q}\nคำตอบ:`;
}

/* ===== Term match ===== */
const normalize = (s = "") =>
  s.toLowerCase().normalize("NFKD").replace(/\s+/g, " ").trim();

function matchTermSmart(termsCache, userText) {
  const q = normalize(userText);
  let best = null, bestScore = 0;
  for (const t of termsCache) {
    const termEN = normalize(t.term || "");
    const termTH = normalize(t.term_th || "");
    const aliases = (t.aliases || []).map(normalize);
    const keywords = (t.keywords || []).map(normalize);

    let score = 0;
    if ((termEN && q.includes(termEN)) || (termTH && q.includes(termTH))) score = 1;
    if (!score && termEN) {
      const parts = termEN.split(" ").filter(Boolean);
      const ratio = parts.length ? parts.filter(p => q.includes(p)).length / parts.length : 0;
      if (ratio >= 0.5) score = Math.max(score, 0.75);
    }
    if (aliases.some(a => q.includes(a))) score = Math.max(score, 0.8);
    if (keywords.some(k => q.includes(k))) score = Math.max(score, 0.6);

    if (score > bestScore) { best = t; bestScore = score; }
  }
  return bestScore >= 0.6 ? best : null;
}

export default function ChatScreen() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { sender: "bot", text: "ยินดีต้อนรับ! ฉันพร้อมตอบคำถามของคุณแล้วครับ" },
  ]);
  const [image, setImage] = useState(null);
  const scrollViewRef = useRef();
  const termsRef = useRef([]);

  /* โหลดคำศัพท์ */
  useEffect(() => {
    (async () => {
      try {
        const snap = await getDocs(collection(db, "cyber_terms"));
        termsRef.current = snap.docs.map(d => d.data());
      } catch (e) {
        console.warn("⚠️ โหลดคำศัพท์ไม่สำเร็จ:", e?.message || e);
      }
    })();
  }, []);

  /* เลือกรูป */
  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setMessages(prev => [...prev, { sender: "bot", text: "ต้องอนุญาตเข้าถึงรูปภาพก่อนนะครับ" }]);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      base64: true,
      allowsEditing: false,
    });
    if (!result.canceled) {
      const a = result.assets[0];
      const mime = a.type === "image" && a.mimeType ? a.mimeType : "image/jpeg";
      setImage({ uri: a.uri, base64: a.base64, mime });
    }
  };

  /* ส่งข้อความ */
  const sendMessage = async () => {
    const text = input.trim();
    if (!text && !image) return;

    setMessages(prev => [
      ...prev,
      { sender: "user", text: image ? text || "(ส่งรูปภาพ)" : text, image: image?.uri },
    ]);

    const imageToSend = image;
    setInput("");
    setImage(null);

    const found = text ? matchTermSmart(termsRef.current, text) : null;
    if (found) {
      const reply =
        `🛡️ ${found.term}${found.term_th ? ` (${found.term_th})` : ""}\n\n` +
        `${found.meaning || "—"}` +
        `${found.category ? `\nหมวดหมู่: ${found.category}` : ""}` +
        `${found.year ? `\nปี: ${found.year}` : ""}`;
      setMessages(prev => [...prev, { sender: "bot", text: reply }]);
      return;
    }

    try {
      const parts = [{ text: buildPrompt(text) }];
      if (imageToSend?.base64) {
        parts.push({ inlineData: { data: imageToSend.base64, mimeType: imageToSend.mime || "image/jpeg" } });
      }
      const res = await fetch(`${GEMINI_ENDPOINT}?key=${GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { maxOutputTokens: 500, temperature: 0.3 },
        }),
      });
      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "❗️ไม่มีคำตอบ";
      setMessages(prev => [...prev, { sender: "bot", text: reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { sender: "bot", text: e?.message || "เกิดข้อผิดพลาดในการเชื่อมต่อ API" }]);
    }
  };

  const disabled = input.trim().length === 0 && !image;

  return (
    <LinearGradient colors={["#000000", "#000428", "#004e92", "#00b09b"]} style={styles.background}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.select({ ios: "padding", android: "height" })}
          keyboardVerticalOffset={Platform.OS === "ios" ? 70 : 20}
          style={{ flex: 1 }}
        >
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={styles.messages}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            {messages.map((m, i) => (
              <View key={i} style={[styles.messageRow, m.sender === "user" ? styles.rowUser : styles.rowBot]}>
                <View style={[styles.iconContainer, m.sender === "user" && { marginLeft: 8, marginRight: 0 }]}>
                  <Ionicons
                    name={m.sender === "user" ? "person-circle-sharp" : "flash-sharp"}
                    size={24}
                    color={m.sender === "user" ? "#E0F7FA" : "#00B09B"}
                  />
                </View>
                <View style={[styles.bubble, m.sender === "user" ? styles.userBubble : styles.botBubble]}>
                  {m.image && <Image source={{ uri: m.image }} style={styles.sentImage} />}
                  <Text style={m.sender === "user" ? styles.userText : styles.botText}>{m.text}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          {/* ===== Input Bar ===== */}
          <View style={styles.inputBarWrapper}>
            <View style={styles.inputCard}>
              <TouchableOpacity style={styles.iconBtn} onPress={pickImage}>
                <Ionicons name="add" size={22} color="#0b3d91" />
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                {image && (
                  <View style={styles.previewContainer}>
                    <View style={styles.previewImgWrapper}>
                      <Image source={{ uri: image.uri }} style={styles.previewImg} />
                      <TouchableOpacity
                        onPress={() => setImage(null)}
                        style={styles.previewRemove}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Ionicons name="close" size={16} color="#fff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* ✅ ห่อ TextInput ด้วย ScrollView ของตัวเอง */}
                <ScrollView
                  style={{ maxHeight: 200 }}          // สูงสุด ~5–6 บรรทัด แล้วค่อยเลื่อน
                  nestedScrollEnabled={true}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                 <TextInput
  value={input}
  onChangeText={setInput}
  placeholder={image ? "เพิ่มคำบรรยาย..." : "พิมพ์ข้อความ"}
  placeholderTextColor="#9aa3af"
  style={[styles.input, {
    backgroundColor: "transparent",  // ✅ กำหนดเองให้ชัด
    borderWidth: 0,                  // ✅ ไม่มีเส้นกรอบ
    borderBottomWidth: 0,            // ✅ ไม่มีเส้นใต้
  }]}
  multiline
  scrollEnabled={false}
  textAlignVertical="top"
  returnKeyType="send"
  blurOnSubmit={false}
  onSubmitEditing={sendMessage}
  underlineColorAndroid="transparent"
/>

                </ScrollView>
              </View>

              <TouchableOpacity
                style={[styles.sendBtnContainer, disabled && styles.sendBtnDisabled]}
                onPress={sendMessage}
                disabled={disabled}
                activeOpacity={0.7}
              >
                <LinearGradient
                  colors={disabled ? ["#cbd5e1", "#e2e8f0"] : ["#007aff", "#0051a8"]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={styles.sendBtnGradient}
                >
                  <Ionicons
                    name="send"
                    size={20}
                    color={disabled ? "#94a3b8" : "#fff"}
                    style={{ transform: [{ rotate: "-5deg" }] }}
                  />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  safe: { flex: 1, paddingTop: 50 },

  messages: { paddingTop: 20, paddingBottom: 60, paddingHorizontal: 16 },

  messageRow: { flexDirection: "row", alignItems: "flex-start", marginVertical: 8 },
  rowBot: { alignSelf: "flex-start" },
  rowUser: { flexDirection: "row-reverse", justifyContent: "flex-start", alignSelf: "flex-end" },

  iconContainer: {
    width: 34, height: 34, borderRadius: 17, marginRight: 8,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)", marginTop: 4,
  },

  bubble: { padding: 12, maxWidth: "80%", borderRadius: 16 },
  sentImage: {
    width: "100%", height: undefined, aspectRatio: 1.6,
    borderRadius: 12, marginBottom: 8, resizeMode: "contain",
  },

  botBubble: { backgroundColor: "#FFFFFF" },
  botText: { color: "#1a1a1a", fontSize: 15, lineHeight: 20 },

  userBubble: { backgroundColor: "rgba(100, 149, 237, 0.4)" },
  userText: { color: "#E0F7FA", fontSize: 15, lineHeight: 20 },

  /* ===== Input area ===== */
  inputBarWrapper: { paddingHorizontal: 12, paddingBottom: Platform.OS === "ios" ? 20 : 22, paddingTop: 6 },
  inputCard: {
    flexDirection: "row",
    alignItems: "flex-start",       // ให้ TextInput ยืดแนวตั้งได้จริง
    backgroundColor: "rgba(255,255,255,0.98)",
    borderRadius: 28,
    paddingHorizontal: 10,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(11,61,145,0.1)",
    alignItems: "center", justifyContent: "center",
    marginRight: 6,
  },

  previewContainer: { flexDirection: "row", alignItems: "flex-start", marginLeft: 6, marginBottom: 6, paddingRight: 10 },
  previewImgWrapper: { alignSelf: "flex-start", marginRight: 8 },
  previewImg: { width: 56, height: 56, borderRadius: 10 },
  previewRemove: {
    position: "absolute", top: -6, right: -6, width: 22, height: 22,
    borderRadius: 11, backgroundColor: "#ef4444", alignItems: "center", justifyContent: "center",
  },

  // ⬇️ ไม่คุม height เอง ปล่อย ScrollView ด้านนอกจัดการ
  input: {
    flex: 1,
    fontSize: 16,
    color: "#0b1220",
    paddingHorizontal: 10,
    paddingTop: Platform.OS === "android" ? 14 : 10,  // กันหัวบรรทัดโดนกิน (ภาษาไทย)
    paddingBottom: 10,
    textAlignVertical: "top",
    includeFontPadding: true,
    minHeight: 40,
  },

  sendBtnContainer: {
    width: 48, height: 48, borderRadius: 24,
    alignItems: "center", justifyContent: "center",
    marginLeft: 8, shadowColor: "#000", shadowOpacity: 0.2,
    shadowRadius: 5, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  sendBtnGradient: { width: "100%", height: "100%", borderRadius: 24, alignItems: "center", justifyContent: "center" },
  sendBtnDisabled: { opacity: 0.6 },
});

// NewsScreen.js (AUTO-SCROLL READY)
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Platform,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

// Firestore
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

const { width, height } = Dimensions.get("window");

// ---------- Utils ----------
const getFormattedDate = () => {
  const today = new Date();
  return `${today.getDate()} ต.ค. ${today.getFullYear() + 543}`;
};

/* ===== Newsdata.io ===== */
const NEWSDATA_API_KEY = "pub_11af1b53b98447f387ea66c0fe321839";
const NEWS_KEYWORDS = [
  "คอลเซ็นเตอร์",
  "หลอกลงทุน",
  "ฟิชชิ่ง",
  "ดูดเงิน",
  "สแกม",
  "ไซเบอร์",
  "บัญชีผิดปกติ",
  "m-flow",
];

const buildNewsdataUrl = (nextPageToken = null) => {
  const q = encodeURIComponent(NEWS_KEYWORDS.join(" OR "));
  const base = `https://newsdata.io/api/1/news?apikey=${NEWSDATA_API_KEY}&q=${q}&language=th&country=th&category=top,technology`;
  return nextPageToken ? `${base}&page=${nextPageToken}` : base;
};

const formatThaiDate = (iso) => {
  if (!iso) return getFormattedDate();
  const d = new Date(iso);
  return `${d.getDate()} ${d.toLocaleString("th-TH", { month: "short" })}. ${
    d.getFullYear() + 543
  }`;
};

const pickIcon = (title = "") => {
  const t = (title || "").toLowerCase();
  if (t.includes("ลงทุน") || t.includes("หุ้น") || t.includes("เงิน"))
    return "cash";
  if (t.includes("ปลอม") || t.includes("ฟิชชิ่ง") || t.includes("phishing"))
    return "alert-circle";
  if (t.includes("ธนาคาร") || t.includes("ความปลอดภัย")) return "lock-closed";
  if (t.includes("ai") || t.includes("เสียง")) return "people";
  return "alert-circle";
};

const fetchLatestNews = async () => {
  const MAX_ITEMS = 10;
  const MAX_DESC_LENGTH = 250;
  const all = [];
  let nextPage = null;

  try {
    for (let i = 0; i < 5 && all.length < MAX_ITEMS; i++) {
      const url = buildNewsdataUrl(nextPage);
      const res = await fetch(url);
      const json = await res.json();

      const batch = (json.results || [])
        .filter((it) => !!it.image_url)
        .map((it) => {
          let shortDesc = (it.description || it.content || "").trim();
          if (shortDesc.length > MAX_DESC_LENGTH)
            shortDesc = shortDesc.substring(0, MAX_DESC_LENGTH) + "…";
          return {
            icon: pickIcon(it.title || it.description),
            headline: it.title || "(ไม่มีหัวข่าว)",
            desc: shortDesc,
            thumbnail: it.image_url,
            date: formatThaiDate(it.pubDate),
            link: it.link,
          };
        });

      all.push(...batch);
      if (!json.nextPage || all.length >= MAX_ITEMS) break;
      nextPage = json.nextPage;
    }

    if (all.length === 0) {
      return MOCK_API_RESPONSE.map((n) => {
        const short =
          n.desc.length > MAX_DESC_LENGTH
            ? n.desc.substring(0, MAX_DESC_LENGTH) + "…"
            : n.desc;
        return {
          ...n,
          desc: short,
          date: n.date === "วันนี้" ? getFormattedDate() : n.date,
        };
      }).slice(0, MAX_ITEMS);
    }
    return all.slice(0, MAX_ITEMS);
  } catch (err) {
    console.error("Error fetching Newsdata:", err);
    return MOCK_API_RESPONSE.map((n) => {
      const short =
        n.desc.length > MAX_DESC_LENGTH
          ? n.desc.substring(0, MAX_DESC_LENGTH) + "…"
          : n.desc;
      return {
        ...n,
        desc: short,
        date: n.date === "วันนี้" ? getFormattedDate() : n.date,
      };
    }).slice(0, MAX_ITEMS);
  }
};

// ---------- UI: Card ข่าว ----------
const NewsItemCard = ({ icon, headline, desc, date, thumbnail, link }) => {
  const handlePress = () => {
    if (link)
      Linking.openURL(link).catch((err) =>
        console.error("Failed to open URL:", err)
      );
  };
  return (
    <TouchableOpacity
      style={styles.mainCard}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.headlineWrapper}>
        <Ionicons
          name={icon}
          size={20}
          color="#004e92"
          style={{ marginRight: 8 }}
        />
        <Text style={styles.headline} numberOfLines={2} ellipsizeMode="tail">
          {(headline || "").replace(/\u00A0/g, " ")}
        </Text>
      </View>

      {thumbnail && (
        <ExpoImage
          source={{ uri: thumbnail }}
          style={styles.newsThumbnail}
          contentFit="cover"
          transition={200}
        />
      )}

      <Text style={styles.desc} numberOfLines={5}>
        {desc}
      </Text>
      <Text style={styles.dateText}>
        อัปเดตเมื่อ: {date}
        {link && <Text style={styles.linkText}> (คลิกเพื่ออ่านฉบับเต็ม)</Text>}
      </Text>
    </TouchableOpacity>
  );
};

// ---------- ดึงรูปประชาสัมพันธ์ (Firestore) ----------
async function fetchPromoImages() {
  try {
    const snap = await getDocs(collection(db, "promos"));
    return snap.docs.map((d) => d.data()?.imageUrl).filter(Boolean);
  } catch (e) {
    console.log("fetchPromoImages error:", e);
    return [];
  }
}

// ---------- Screen ----------
export default function NewsScreen() {
  const [latestNews, setLatestNews] = useState([]);
  const [isNewsLoading, setIsNewsLoading] = useState(true);

  const [promoImages, setPromoImages] = useState([]);
  const [isPromoLoading, setIsPromoLoading] = useState(true);

  // ---- Auto-scroll controls for promo ----
  const scrollRef = useRef(null);
  const [currentPromoIndex, setCurrentPromoIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  // กำหนดความกว้างต่อ 1 การ์ด = ความกว้างรูป (width*0.9) + ช่องว่างซ้ายขวารวม 16
  const CARD_WIDTH = width * 0.9 + 16;
  const AUTOPLAY_MS = 3000; // 3 วินาทีต่อสไลด์

  // ข่าว
  useEffect(() => {
    (async () => {
      setIsNewsLoading(true);
      const newsData = await fetchLatestNews().catch(() => []);
      setLatestNews((newsData || []).slice(0, 10));
      setIsNewsLoading(false);
    })();
  }, []);

  // รูปประชาสัมพันธ์
  useEffect(() => {
    (async () => {
      setIsPromoLoading(true);
      const urls = await fetchPromoImages();
      setPromoImages(urls);
      setIsPromoLoading(false);
    })();
  }, []);

  // เริ่มเลื่อนไป index 0 เมื่อรูปโหลดเสร็จ
  useEffect(() => {
    if (promoImages.length > 0 && scrollRef.current) {
      scrollRef.current.scrollTo({ x: 0, y: 0, animated: false });
      setCurrentPromoIndex(0);
    }
  }, [promoImages.length]);

  // วนเลื่อนอัตโนมัติ
  useEffect(() => {
    if (!autoPlay || promoImages.length <= 1) return;
    const id = setInterval(() => {
      setCurrentPromoIndex((prev) => {
        const next = (prev + 1) % promoImages.length;
        if (scrollRef.current) {
          scrollRef.current.scrollTo({
            x: next * CARD_WIDTH,
            y: 0,
            animated: true,
          });
        }
        return next;
      });
    }, AUTOPLAY_MS);

    return () => clearInterval(id);
  }, [autoPlay, promoImages.length, CARD_WIDTH]);

  // sync index เมื่อผู้ใช้ปัดเอง
  const handleMomentumEnd = (e) => {
    const x = e?.nativeEvent?.contentOffset?.x || 0;
    const idx = Math.round(x / CARD_WIDTH);
    setCurrentPromoIndex(Math.max(0, Math.min(idx, promoImages.length - 1)));
  };

  return (
    <LinearGradient
      colors={["#000000", "#000428", "#004e92", "#00b09b"]}
      style={styles.background}
    >
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.mainScrollContainer}>
          <View style={styles.header}>
            <Text style={styles.title}>📢 Cyber & Call Center Alert</Text>
          </View>

          {/* ภาพประชาสัมพันธ์ (เฉพาะรูปจาก Firestore) */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>💡 ภาพประชาสัมพันธ์</Text>
          </View>

          <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={promoStyles.scrollContainer}
            decelerationRate="fast"
            snapToInterval={CARD_WIDTH}
            snapToAlignment="center"
            onMomentumScrollEnd={handleMomentumEnd}
            // แตะ/ลากเพื่อหยุดชั่วคราว แล้วปล่อยเพื่อเล่นต่อ
            onTouchStart={() => setAutoPlay(false)}
            onTouchEnd={() => setAutoPlay(true)}
            onScrollBeginDrag={() => setAutoPlay(false)}
            onScrollEndDrag={() => setAutoPlay(true)}
            // ป้องกัน overscroll กระตุกบน iOS
            bounces={false}
          >
            {isPromoLoading ? (
              <View style={promoStyles.loaderCard}>
                <ActivityIndicator size="large" color="#FFD700" />
                <Text style={promoStyles.loaderText}>กำลังโหลดภาพ…</Text>
              </View>
            ) : promoImages.length > 0 ? (
              promoImages.map((uri, idx) => (
                <View key={idx} style={promoStyles.card}>
                  <ExpoImage
                    source={{ uri }}
                    style={promoStyles.image}
                    contentFit="cover"
                    transition={200}
                  />
                </View>
              ))
            ) : (
              <View style={promoStyles.loaderCard}>
                <Text style={promoStyles.loaderText}>
                  ยังไม่มีภาพใน Firestore (คอลเลกชัน "promos")
                </Text>
              </View>
            )}
          </ScrollView>

          {/* จุดบอกตำแหน่ง (indicator) แบบง่าย */}
          {promoImages.length > 1 && (
            <View style={promoStyles.dotsRow}>
              {promoImages.map((_, i) => (
                <View
                  key={`dot-${i}`}
                  style={[
                    promoStyles.dot,
                    i === currentPromoIndex ? promoStyles.dotActive : null,
                  ]}
                />
              ))}
            </View>
          )}

          {/* ข่าวอัปเดต */}
          <View style={[styles.sectionHeader, { marginTop: 25 }]}>
            <Text style={styles.sectionTitle}>📰 รายงานข่าวอัปเดต</Text>
          </View>
          <View style={styles.verticalFeedContainer}>
            {isNewsLoading ? (
              <ActivityIndicator
                size="large"
                color="#FFD700"
                style={{ padding: 20 }}
              />
            ) : latestNews.length > 0 ? (
              latestNews.map((news, index) => (
                <NewsItemCard
                  key={index}
                  icon={news.icon}
                  headline={news.headline}
                  desc={news.desc}
                  date={news.date}
                  thumbnail={news.thumbnail}
                  link={news.link}
                />
              ))
            ) : (
              <Text style={styles.noDataText}>ไม่พบข่าวในขณะนี้</Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

/* ===== Styles ===== */
const styles = StyleSheet.create({
  background: { flex: 1 },
  safe: {
    flex: 1,
    paddingTop: Platform.OS === "ios" ? 70 : 50,
    paddingBottom: 0,
  },
  mainScrollContainer: { paddingBottom: 40 },
  header: { paddingHorizontal: 18, paddingBottom: 10 },
  sectionHeader: { paddingHorizontal: 18, marginBottom: 8, marginTop: 15 },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: "#C0C0C0" },
  verticalFeedContainer: { paddingHorizontal: 18, paddingTop: 10 },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#FFD700",
    textAlign: "left",
  },

  mainCard: {
    backgroundColor: "rgba(255,255,255,0.95)",
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
    overflow: "hidden",
  },
  headlineWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  headline: {
    fontSize: 16,
    fontWeight: "800",
    color: "#004e92",
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    lineHeight: 20,
    ...(Platform.OS === "android"
      ? { textBreakStrategy: "simple", includeFontPadding: false }
      : {}),
  },
  desc: { fontSize: 14, color: "#333", lineHeight: 22, marginBottom: 10 },
  dateText: { fontSize: 12, color: "#666", marginTop: 8, textAlign: "right" },
  linkText: { color: "#004e92", fontWeight: "bold" },
  newsThumbnail: {
    width: "100%",
    height: 150,
    borderRadius: 8,
    marginBottom: 12,
    marginTop: 10,
  },
  footerText: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.7)",
    textAlign: "center",
    marginTop: 20,
  },
  noDataText: {
    fontSize: 16,
    color: "#C0C0C0",
    textAlign: "center",
    marginTop: 20,
  },
});

const promoStyles = StyleSheet.create({
  scrollContainer: { paddingHorizontal: 10, paddingBottom: 10 },
  card: {
    width: width * 0.9,
    height: 220,
    borderRadius: 12,
    overflow: "hidden",
    marginHorizontal: 8,
    shadowColor: "#000",
    shadowOpacity: 0.8,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
    backgroundColor: "#111",
  },
  image: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  loaderCard: {
    width: width * 0.9,
    height: 220,
    borderRadius: 12,
    marginHorizontal: 8,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  loaderText: { color: "#fff", marginTop: 8, fontSize: 12 },

  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  dotActive: {
    backgroundColor: "#FFD700",
    transform: [{ scale: 1.2 }],
  },
});

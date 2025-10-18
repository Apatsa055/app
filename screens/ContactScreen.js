import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Platform,
  Linking,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  TextInput,
  ImageBackground,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebaseConfig";

// แบ่ง array เป็นชุดย่อย
const chunkArray = (arr, size) => {
  const result = [];
  for (let i = 0; i < arr.length; i += size) result.push(arr.slice(i, i + size));
  return result;
};

export default function ContactScreen() {
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const PAGE_SIZE = 8;

  /* ---------------- SLIDER ---------------- */
  const slideImages = useMemo(
    () => [
      "https://www.antifakenewscenter.com/wp-content/uploads/2024/05/Web-10.webp",
      "https://www.checkraka.com/uploaded/img/content/130816/App_Whocall_02.jpg",
      "https://www.antifakenewscenter.com/wp-content/uploads/2025/05/Web-11.webp",
      "https://img.salehere.co.th/p/1200x0/2022/09/06/exbxqogj60pb.jpg",
      "https://image.bangkokbiznews.com/uploads/images/contents/w1024/2024/05/fu4eQu7wPbtpgnI2rUSF.webp?x-image-process=style/lg-webp"
    ],
    []
  );

  const sliderRef = useRef(null);
  const [currentImage, setCurrentImage] = useState(0);
  const screenWidth = Dimensions.get("window").width;
  const horizontalPadding = 18 * 2;
  const slideWidth = screenWidth - horizontalPadding;
  const slideHeight = (slideWidth * 9) / 16;

  // ---- Auto slide: หยุดเมื่อแตะ และ "ปล่อยแล้วเลื่อนทันที" ----
  const autoRef = useRef(null);

  const startAuto = useCallback(() => {
    if (autoRef.current) return;
    autoRef.current = setInterval(() => {
      setCurrentImage((prev) => {
        const next = (prev + 1) % slideImages.length;
        sliderRef.current?.scrollTo?.({ x: next * slideWidth, animated: true });
        return next;
      });
    }, 4000);
  }, [slideImages.length, slideWidth]);

  const stopAuto = useCallback(() => {
    if (autoRef.current) {
      clearInterval(autoRef.current);
      autoRef.current = null;
    }
  }, []);

  useEffect(() => {
    startAuto();
    return () => stopAuto();
  }, [startAuto, stopAuto]);

  /* ---------------- หน่วยงานภาครัฐ ---------------- */
  const govContacts = useMemo(
    () => [
      {
        name: "ตำรวจ (เหตุฉุกเฉิน)",
        desc: "แจ้งเหตุด่วน เหตุร้าย / ฉุกเฉิน",
        phone: "191",
        displayPhone: "191",
        icon: "shield-checkmark-outline",
      },
      {
        name: "สายด่วนป้องกันภัยไซเบอร์",
        desc: "แจ้งภัยคุกคามออนไลน์ / หลอกลวงออนไลน์",
        phone: "1441",
        displayPhone: "1441",
        icon: "alert-circle-outline",
      },
      {
        name: "ธนาคารแห่งประเทศไทย",
        desc: "สอบถามข้อมูลทางการเงินและบัญชี",
        phone: "1213",
        displayPhone: "1213",
        icon: "cash-outline",
      },
    ],
    []
  );

  /* ---------------- ดึงข้อมูลธนาคารจาก Firestore ---------------- */
  useEffect(() => {
    const fetchBanks = async () => {
      try {
        const snap = await getDocs(collection(db, "bankHotlines"));
        const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

        const mapped = rows.map((b) => {
          const displayPhone =
            b?.hotlineTypes?.general ||
            b?.hotlineTypes?.lostAccount ||
            b?.hotlineTypes?.lostCard ||
            "";
          return {
            name: b.nameTH || b.shortName || b.id,
            desc: "สายด่วนแจ้งเหตุฉุกเฉินทางการเงิน (อายัดบัญชี)",
            phone: displayPhone || "-",
            displayPhone: displayPhone || "-",
            imageUrl: b.logoUrl || null,
          };
        });

        mapped.sort((a, b) => (a.name || "").localeCompare(b.name || "", "th"));
        setBanks(mapped);
      } catch (e) {
        console.error("❌ Error fetching bankHotlines:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchBanks();
  }, []);

  /* ---------------- รวมรายการ + ค้นหา + หน้า ---------------- */
  const allContacts = useMemo(() => [...govContacts, ...banks], [govContacts, banks]);

  const filteredContacts = useMemo(() => {
    if (!search.trim()) return allContacts;
    const lower = search.trim().toLowerCase();
    return allContacts.filter((c) => (c.name || "").toLowerCase().includes(lower));
  }, [search, allContacts]);

  const [currentPage, setCurrentPage] = useState(0);
  useEffect(() => {
    setCurrentPage(0);
  }, [search, banks.length]);

  const totalItems = filteredContacts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const startIndex = currentPage * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, totalItems);
  const pageItems = filteredContacts.slice(startIndex, endIndex);
  const chunkedContacts = useMemo(() => chunkArray(pageItems, 2), [pageItems]);

  // ปุ่มหน้าแบบ "วนลูป"
  const handleNext = () => setCurrentPage((p) => (p + 1) % totalPages);
  const handlePrev = () => setCurrentPage((p) => (p - 1 + totalPages) % totalPages);

  if (loading) {
    return (
      <LinearGradient colors={["#000000", "#000428", "#004e92", "#00b09b"]} style={styles.background}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={{ color: "#fff", marginTop: 10 }}>กำลังโหลดข้อมูล...</Text>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={["#000000", "#000428", "#004e92", "#00b09b"]} style={styles.background}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>หน่วยงานและสายด่วนสำหรับแจ้งเหตุฉุกเฉิน / อายัดบัญชี</Text>

          {/* ค้นหา */}
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color="#444" style={{ marginRight: 6 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="ค้นหาธนาคารหรือหน่วยงาน..."
              placeholderTextColor="#888"
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
            />
          </View>

          {/* กริดข้อมูล */}
          {chunkedContacts.map((row, idx) => (
            <View key={idx} style={styles.row}>
              {row.map((item, i) => (
                <View key={i} style={styles.halfCardWrapper}>
                  <TouchableOpacity
                    style={styles.card}
                    onPress={() => item.phone && Linking.openURL(`tel:${item.phone}`)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.cardHeader}>
                      {item.imageUrl ? (
                        <Image source={{ uri: item.imageUrl }} style={styles.logoImage} resizeMode="contain" />
                      ) : (
                        <Ionicons
                          name={item.icon || "call-outline"}
                          size={20}
                          color="#004e92"
                          style={{ marginRight: 8 }}
                        />
                      )}
                      <View style={styles.nameWrap}>
                        <Text style={styles.headline}>{item.name}</Text>
                      </View>
                    </View>
                    <Text style={styles.desc} numberOfLines={3}>{item.desc}</Text>
                    <Text style={styles.phone}>📞 {item.displayPhone || "-"}</Text>
                  </TouchableOpacity>
                </View>
              ))}
              {row.length === 1 && <View style={styles.halfCardWrapper} />}
            </View>
          ))}

          {/* ปุ่มเปลี่ยนหน้า (วนลูป) */}
          {totalPages > 1 && (
            <View style={styles.pagerRow}>
              {/* ย้อนหน้า (วนไปหน้าสุดท้ายได้) */}
              <TouchableOpacity
                onPress={handlePrev}
                style={styles.circleButton}
                accessibilityLabel="หน้าก่อนหน้า (วน)"
                activeOpacity={0.8}
              >
                <Ionicons name="chevron-back" size={18} color="#004e92" />
              </TouchableOpacity>

              {/* ตัวเลขหน้า */}
              <View style={{ paddingHorizontal: 6, paddingVertical: 4 }}>
                <Text style={styles.pageNumber}>{`${currentPage + 1}/${totalPages}`}</Text>
              </View>

              {/* ถัดไป (วนกลับหน้า 1 ได้) */}
              <TouchableOpacity
                onPress={handleNext}
                style={styles.circleButton}
                accessibilityLabel="หน้าถัดไป (วน)"
                activeOpacity={0.8}
              >
                <Ionicons name="chevron-forward" size={18} color="#004e92" />
              </TouchableOpacity>
            </View>
          )}

          {/* Slider */}
          <View style={styles.sliderContainer}>
            <ScrollView
              ref={sliderRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              pagingEnabled
              onTouchStart={stopAuto}
              onTouchEnd={startAuto}          // ปล่อยแล้วเริ่มเลื่อนทันที
              onScrollBeginDrag={stopAuto}
              onScrollEndDrag={startAuto}     // ปล่อยแล้วเริ่มเลื่อนทันที
              onMomentumScrollEnd={(e) => {
                const x = e.nativeEvent.contentOffset.x;
                const index = Math.round(x / slideWidth);
                setCurrentImage(index);
              }}
            >
              {slideImages.map((uri, idx) => (
                <View key={idx} style={[styles.slide, { width: slideWidth, height: slideHeight }]}>
                  <Image source={{ uri }} style={styles.slideImage} resizeMode="contain" />
                </View>
              ))}
            </ScrollView>
            <View style={styles.dotContainer}>
              {slideImages.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, { opacity: currentImage === i ? 1 : 0.35, width: currentImage === i ? 12 : 6 }]}
                />
              ))}
            </View>
          </View>

          {/* ตรวจสอบข้อมูล */}
          <Text style={styles.sectionTitle}>ตรวจสอบข้อมูลที่น่าสงสัยจากเว็บไซต์ทางการ</Text>

          {/* CheckGon */}
          <TouchableOpacity
            style={styles.checkerCardNew}
            activeOpacity={0.9}
            onPress={() => Linking.openURL("https://checkgon.go.th/")}
          >
            <ImageBackground
              source={{ uri: "https://checkgon.go.th/CheckgonLogoV2.png" }}
              style={styles.logoCard}
              imageStyle={styles.logoImageBg}
              resizeMode="contain"
            />
            <LinearGradient colors={["rgba(2,132,199,0.85)", "rgba(2,132,199,0.35)"]} style={styles.textSection}>
              <Text style={styles.checkerTitleNew}>CheckGon.go.th</Text>
              <Text style={styles.webDesc}>เว็บไซต์ตรวจสอบเบอร์โทรศัพท์และบัญชีธนาคารจากภาครัฐ</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* WhosCheat */}
          <TouchableOpacity
            style={styles.checkerCardNew}
            activeOpacity={0.9}
            onPress={() => Linking.openURL("https://www.whoscheat.com/")}
          >
            <ImageBackground
              source={{ uri: "https://www.whoscheat.com/Images/logo3.png" }}
              style={styles.logoCard}
              imageStyle={styles.logoImageBg}
              resizeMode="contain"
            />
            <LinearGradient colors={["rgba(2,132,199,0.85)", "rgba(2,132,199,0.35)"]} style={styles.textSection}>
              <Text style={styles.checkerTitleNew}>WhosCheat.com</Text>
              <Text style={styles.webDesc}>ฐานข้อมูลมิจฉาชีพออนไลน์ ใช้ตรวจสอบชื่อ บัญชี เบอร์โทร และช่องทางโอนเงิน</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1 },
  safe: { flex: 1, paddingTop: Platform.OS === "ios" ? 70 : 50 },
  container: { paddingHorizontal: 18, paddingBottom: 20 },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 14, color: "#fff" },

  // ค้นหา
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(250,250,255,0.88)",
    borderRadius: 15,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 12, color: "#222" },

  // Slider
  sliderContainer: { marginTop: 14, marginBottom: 16 },
  slide: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    overflow: "hidden",
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  slideImage: { width: "100%", height: "100%" },
  dotContainer: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 8 },
  dot: { height: 6, borderRadius: 3, backgroundColor: "#fff", marginHorizontal: 4 },

  sectionTitle: { color: "#fff", fontSize: 16, fontWeight: "700", marginBottom: 10 },

  // การ์ดตรวจสอบ
  checkerCardNew: {
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 22,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 2,
    borderColor: "#0284c7",
    shadowColor: "#0284c7",
    backgroundColor: "rgba(0, 61, 92, 0.85)"
  },

  logoCard: { width: "100%", height: 140 },
  logoImageBg: { width: "100%", height: "100%", borderRadius: 18 },

  textSection: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(2,132,199,0.6)",
  },

  checkerTitleNew: { fontSize: 16, fontWeight: "700", color: "#fff", marginBottom: 4 },
  webDesc: { fontSize: 13, color: "#f1f5f9", textAlign: "center", lineHeight: 18 },

  // อื่น ๆ
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  halfCardWrapper: { width: "48.5%" },
  card: {
    minHeight: 150,
    backgroundColor: "rgba(255,255,255,0.92)",
    padding: 12,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  logoImage: { width: 30, height: 30, borderRadius: 6, marginRight: 8 },
  nameWrap: { flex: 1, minWidth: 0 },
  headline: { fontSize: 12, fontWeight: "700", color: "#0b1220", lineHeight: 16, flexShrink: 1, flexWrap: "wrap" },
  desc: { fontSize: 11, color: "#333", lineHeight: 16, marginBottom: 6 },
  phone: { fontSize: 11, fontWeight: "600", color: "#007aff" },

  pagerRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 14, marginBottom: 6 },
  circleButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  pageNumber: { color: "#fff", fontSize: 14, fontWeight: "700" },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});

import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  SafeAreaView, ScrollView, Alert, Linking, StatusBar, Platform,
  KeyboardAvoidingView, Modal 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [ogrenci, setOgrenci] = useState({ okulNo: '', ad: '', soyad: '', bolum: '', fakulte: '' });
  
  const [bakiye, setBakiye] = useState(125.50);
  const [gecmis, setGecmis] = useState([]);
  const [gecmisGoster, setGecmisGoster] = useState(false);

  // Kamera State'leri
  const [kameraAcik, setKameraAcik] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const adRef = useRef();
  const soyadRef = useRef();
  const bolumRef = useRef();
  const fakulteRef = useRef();

  useEffect(() => { checkUser(); }, []);

  const checkUser = async () => {
    try {
      const savedUser = await AsyncStorage.getItem('@user_data');
      if (savedUser) { setOgrenci(JSON.parse(savedUser)); setIsLoggedIn(true); }
    } catch (e) { console.log("Hafıza okuma hatası"); }
  };

  const handleOkulNoChange = (text) => {
    if (/^\d*$/.test(text)) setOgrenci({...ogrenci, okulNo: text});
  };

  const attemptLogin = () => {
    if (ogrenci.okulNo && ogrenci.ad && ogrenci.soyad && ogrenci.bolum && ogrenci.fakulte) {
      Alert.alert(
        "Bilgileri Kaydet",
        "Giriş bilgilerinizi kaydetmek ister misiniz? (Sonraki girişlerde hatırlanır)",
        [
          { text: "Hayır", style: "cancel", onPress: () => setIsLoggedIn(true) },
          { text: "Evet", onPress: async () => {
              await AsyncStorage.setItem('@user_data', JSON.stringify(ogrenci));
              setIsLoggedIn(true);
            }
          }
        ]
      );
    } else { Alert.alert("Eksik Bilgi", "Lütfen tüm alanları doldurun."); }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('@user_data');
    setIsLoggedIn(false);
    setOgrenci({ okulNo: '', ad: '', soyad: '', bolum: '', fakulte: '' });
  };

  const yolTarifiAl = (kampus) => {
    const adres = kampus === 'maslak' 
      ? "Maslak Mahallesi, Taşyoncası Sokak, No: 1V, Sarıyer/İstanbul"
      : "Merkez, Eyüp Sultan Cd. No:11, Kağıthane/İstanbul";
    const url = Platform.select({ ios: `maps:0,0?q=${adres}`, android: `geo:0,0?q=${adres}` });
    Linking.openURL(url);
  };

  // --- KAMERA VE BARKOD OKUMA İŞLEMİ ---
  const kameraAc = async () => {
    if (!permission?.granted) {
      const { status } = await requestPermission();
      if (status !== 'granted') {
        Alert.alert("İzin Gerekli", "Karekod okutmak için kamera izni vermelisiniz.");
        return;
      }
    }
    setKameraAcik(true); // Kamerayı ekrana getir
  };

  const karekodOkundu = ({ data }) => {
    setKameraAcik(false); // Karekodu görür görmez kamerayı kapat
    
    // Bakiye kontrolü yap ve düş
    if (bakiye >= 15) {
      setBakiye(prev => prev - 15);
      const saat = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      setGecmis([{ id: Date.now(), islem: 'Servis Girişi', tutar: '-15.00 ₺', saat: saat }, ...gecmis]);
      Alert.alert("Geçiş Onaylandı ✅", "Servise bindiniz. Bakiyenizden 15 ₺ düşüldü.");
    } else {
      Alert.alert("Yetersiz Bakiye ❌", "Lütfen bakiye yükleyiniz.");
    }
  };

  // --- GİRİŞ EKRANI (Klavyeden Kaçan Tasarım) ---
  if (!isLoggedIn) {
    return (
      <SafeAreaView style={{flex: 1, backgroundColor: '#fff'}}>
        <StatusBar barStyle="dark-content" />
        <KeyboardAvoidingView 
          style={{flex: 1}} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView contentContainerStyle={styles.loginContainer}>
            <Text style={styles.loginTitle}>NishCard</Text>
            <Text style={styles.loginSubtitle}>Kampüs sistemine hoş geldiniz</Text>
            
            <TextInput 
              style={styles.input} placeholder="Okul Numarası" keyboardType="numeric" returnKeyType="next"
              value={ogrenci.okulNo} onChangeText={handleOkulNoChange}
              onSubmitEditing={() => adRef.current.focus()} blurOnSubmit={false}
            />
            <TextInput 
              ref={adRef} style={styles.input} placeholder="Adınız" returnKeyType="next"
              value={ogrenci.ad} onChangeText={(t) => setOgrenci({...ogrenci, ad: t})} 
              onSubmitEditing={() => soyadRef.current.focus()} blurOnSubmit={false}
            />
            <TextInput 
              ref={soyadRef} style={styles.input} placeholder="Soyadınız" returnKeyType="next"
              value={ogrenci.soyad} onChangeText={(t) => setOgrenci({...ogrenci, soyad: t})} 
              onSubmitEditing={() => bolumRef.current.focus()} blurOnSubmit={false}
            />
            <TextInput 
              ref={bolumRef} style={styles.input} placeholder="Bölüm" returnKeyType="next"
              value={ogrenci.bolum} onChangeText={(t) => setOgrenci({...ogrenci, bolum: t})} 
              onSubmitEditing={() => fakulteRef.current.focus()} blurOnSubmit={false}
            />
            <TextInput 
              ref={fakulteRef} style={styles.input} placeholder="Fakülte" returnKeyType="done"
              value={ogrenci.fakulte} onChangeText={(t) => setOgrenci({...ogrenci, fakulte: t})} 
              onSubmitEditing={attemptLogin} 
            />
            <TouchableOpacity style={styles.loginButton} onPress={attemptLogin}>
              <Text style={styles.loginButtonText}>SİSTEME GİRİŞ YAP</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // --- ANA EKRAN ---
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Kamera Modalı (Sadece Butona Basılınca Açılır) */}
      <Modal visible={kameraAcik} animationType="slide">
        <View style={{flex: 1, backgroundColor: 'black'}}>
          <CameraView 
            style={{flex: 1}} 
            facing="back" 
            onBarcodeScanned={karekodOkundu} 
          />
          <TouchableOpacity style={styles.kameraIptalBtn} onPress={() => setKameraAcik(false)}>
            <Text style={styles.kameraIptalText}>İptal Et</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{padding: 20}}>
        <View style={styles.headerRow}>
          <Text style={styles.welcomeText}>Hoşgeldiniz, {ogrenci.ad} {ogrenci.soyad}</Text>
          <TouchableOpacity onPress={handleLogout}><Text style={styles.logoutBtn}>Çıkış</Text></TouchableOpacity>
        </View>

        <View style={styles.balanceRect}>
          <Text style={styles.cardLabel}>Kalan Bakiye</Text>
          <Text style={styles.balanceText}>{bakiye.toFixed(2)} ₺</Text>
        </View>

        {/* Gerçek Kamerayı Açan Buton */}
        <TouchableOpacity style={styles.testBtn} onPress={kameraAc}>
          <Text style={styles.testBtnText}>📸 Servis Karekodunu Okut</Text>
        </TouchableOpacity>

        <View style={styles.row}>
          <TouchableOpacity style={styles.actionBox} onPress={() => Linking.openURL('https://odeme.nisantasi.edu.tr/tr/auth/login')}>
            <Text style={styles.actionIcon}>💳</Text>
            <Text style={styles.actionText}>Bakiye Yükle</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBox, gecmisGoster && {backgroundColor: '#E8E8E8'}]} onPress={() => setGecmisGoster(!gecmisGoster)}>
            <Text style={styles.actionIcon}>📜</Text>
            <Text style={styles.actionText}>İşlem Geçmişi</Text>
          </TouchableOpacity>
        </View>

        {gecmisGoster && (
          <View style={styles.historyContainer}>
            <Text style={styles.sectionTitle}>Son İşlemler</Text>
            {gecmis.length === 0 ? (
              <Text style={{color: '#888'}}>Henüz bir işlem bulunmuyor.</Text>
            ) : (
              gecmis.map(item => (
                <View key={item.id} style={styles.historyItem}>
                  <View>
                    <Text style={styles.historyName}>{item.islem}</Text>
                    <Text style={styles.historyDate}>Bugün | {item.saat}</Text>
                  </View>
                  <Text style={styles.historyAmount}>{item.tutar}</Text>
                </View>
              ))
            )}
          </View>
        )}

        <View style={styles.campusContainer}>
          <Text style={styles.sectionTitle}>Kampüslerimiz 📍</Text>
          <TouchableOpacity style={styles.campusCard} onPress={() => yolTarifiAl('maslak')}>
            <Text style={styles.campusTitle}>Maslak Kampüsü</Text>
            <Text style={styles.campusAddress}>Maslak Mahallesi, Taşyoncası Sokak, No: 1V ve No:1Y Bina Kodu: 34481742, 34398 Sarıyer/İstanbul</Text>
            <Text style={styles.mapLink}>Haritada Aç ↗</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.campusCard} onPress={() => yolTarifiAl('kagithane')}>
            <Text style={styles.campusTitle}>Kağıthane Kampüsü</Text>
            <Text style={styles.campusAddress}>Merkez, Eyüp Sultan Cd. No:11, 34406 Kağıthane/İstanbul</Text>
            <Text style={styles.mapLink}>Haritada Aç ↗</Text>
          </TouchableOpacity>
        </View>

        <View style={{height: 50}} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F4F6' },
  loginContainer: { flexGrow: 1, justifyContent: 'center', padding: 25 },
  loginTitle: { fontSize: 32, fontWeight: '900', color: '#1A1A1A', textAlign: 'center' },
  loginSubtitle: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 30 },
  input: { backgroundColor: '#F5F5F5', padding: 16, borderRadius: 12, marginBottom: 12, fontSize: 16, color: '#333', borderWidth: 1, borderColor: '#EEE' },
  loginButton: { backgroundColor: '#0d0d0d', padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  loginButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 20 },
  welcomeText: { fontSize: 20, fontWeight: 'bold', color: '#333333' },
  logoutBtn: { color: '#FF3B30', fontWeight: '600' },
  balanceRect: { backgroundColor: '#2672cf', padding: 25, borderRadius: 16, marginBottom: 15, width: '100%', elevation: 4 },
  cardLabel: { color: '#ffffff', fontSize: 14, fontWeight: '600', textTransform: 'uppercase' },
  balanceText: { color: '#fff', fontSize: 40, fontWeight: 'bold', marginTop: 8 },
  testBtn: { backgroundColor: '#2672cf', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 20 },
  testBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  actionBox: { backgroundColor: '#fff', width: '48%', padding: 20, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: '#EAEAEA' },
  actionIcon: { fontSize: 28, marginBottom: 8 },
  actionText: { color: '#333', fontWeight: 'bold', fontSize: 14 },
  historyContainer: { backgroundColor: '#fff', padding: 15, borderRadius: 16, marginBottom: 20, borderWidth: 1, borderColor: '#EAEAEA' },
  historyItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', paddingVertical: 12 },
  historyName: { fontWeight: 'bold', color: '#333', fontSize: 15 },
  historyDate: { color: '#888', fontSize: 12, marginTop: 4 },
  historyAmount: { fontWeight: 'bold', color: '#FF3B30', fontSize: 16 },
  campusContainer: { marginTop: 10 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  campusCard: { backgroundColor: '#fff', padding: 18, borderRadius: 16, marginBottom: 15, borderWidth: 1, borderColor: '#EAEAEA' },
  campusTitle: { fontSize: 16, fontWeight: 'bold', color: '#1A1A1A', marginBottom: 8 },
  campusAddress: { fontSize: 13, color: '#666', lineHeight: 20 },
  mapLink: { color: '#007AFF', fontWeight: 'bold', marginTop: 10, fontSize: 13 },
  kameraIptalBtn: { position: 'absolute', bottom: 50, alignSelf: 'center', backgroundColor: '#FF3B30', padding: 15, borderRadius: 25, width: 150, alignItems: 'center' },
  kameraIptalText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
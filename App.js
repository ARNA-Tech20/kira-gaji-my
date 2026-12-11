import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet, useColorScheme, Linking, Image } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { annualTax, marginalRate } from './src/calc/tax';
import { RATES } from './src/calc/rates';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PROFILE, loadProfile, saveProfileDebounced, resetProfile } from './src/storage';
import { addSecondProfile, loadProfiles, saveProfiles, setActiveProfileId, usableProfiles } from './src/profiles';
import { cachedTier, listenPurchases, loadProducts, refreshTier } from './src/billing/billing';
import { TIER_LABEL, limitsFor } from './src/billing/plans';
import { showRewardedAd } from './src/components/rewarded';
import Paywall from './src/ui/Paywall';
import { loadReceipts } from './src/receiptStore';
import { mergeReceiptInputs } from './src/calc/receipts';
import AdBanner from './src/components/AdBanner';

import { THEMES, SEG, rm, num, fmtDate } from './src/ui/theme';
import { AnimatedNumber, FadeIn, PressableScale } from './src/ui/motion';
import {
  TabBar, MoneyField, LockedField, ToggleRow, Stepper, Segmented, Card, Row, HelpSheet, StatusBanner, SectionHeader, BreakdownBar, Legend,
} from './src/ui/components';
import { HELP } from './src/ui/help';
import ReliefAccordion from './src/ui/ReliefAccordion';
import ReceiptsTab, { UNDO_MS } from './src/ui/ReceiptsTab';
import AnimatedSplash from './src/ui/Splash';

const TABS = [
  { key: 'cukai', label: 'Cukai LHDN', icon: 'calculator-outline' },
  { key: 'resit', label: 'Resit', icon: 'receipt-outline' },
];

export default function App() {
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: '#0B3D2E' }}>
        <Main onReady={() => setReady(true)} />
        {!splashDone && <AnimatedSplash ready={ready} onDone={() => setSplashDone(true)} />}
      </View>
    </SafeAreaProvider>
  );
}

function Main({ onReady }) {
  const t = useColorScheme() === 'dark' ? THEMES.dark : THEMES.light;
  const [tab, setTab] = useState('cukai');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState(null); // { msg, action }
  const [notesOpen, setNotesOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [showReliefs, setShowReliefs] = useState(false);
  const [receipts, setReceipts] = useState([]);
  const [receiptYear, setReceiptYear] = useState(new Date().getFullYear());
  const [folder, setFolder] = useState(null);
  const [tier, setTier] = useState('free');
  const [products, setProducts] = useState({});
  const [paywall, setPaywall] = useState(null); // { reason, onUnlocked }
  const [profiles, setProfiles] = useState({ active: 'p1', list: [{ id: 'p1', name: 'Saya' }] });
  const [pdfRewards, setPdfRewards] = useState({});
  const scrollRef = useRef(null);
  const limits = limitsFor(tier);
  const profilesRef = useRef(profiles);
  useEffect(() => {
    profilesRef.current = profiles;
  }, [profiles]);

  const toastTimer = useRef(null);
  const flash = (msg, action) => {
    clearTimeout(toastTimer.current);
    setToast({ msg, action, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), action ? UNDO_MS : 2200);
  };

  // Muat profil aktif dan resitnya
  const openProfile = async (id) => {
    setActiveProfileId(id);
    const [p, list] = await Promise.all([loadProfile(), loadReceipts()]);
    setProfile(p);
    setReceipts(list);
    setFolder(null);
  };

  // Tetapkan tier; jika Pro tamat semasa profil Pasangan dibuka, kembali ke profil pertama
  const applyTier = (tr) => {
    setTier(tr);
    const cur = profilesRef.current;
    const u = usableProfiles(cur, limitsFor(tr).profiles);
    if (u.active !== cur.active) {
      setProfiles({ ...cur, active: u.active });
      openProfile(u.active);
    }
  };

  useEffect(() => {
    (async () => {
      const [tr, ps, rw] = await Promise.all([cachedTier(), loadProfiles(), AsyncStorage.getItem(REWARD_KEY).catch(() => null)]);
      const u = usableProfiles(ps, limitsFor(tr).profiles);
      setTier(tr);
      setProfiles({ ...ps, active: u.active });
      try {
        setPdfRewards(JSON.parse(rw || '{}') || {});
      } catch {
        // abaikan
      }
      await openProfile(u.active);
      setLoaded(true);
      onReady && onReady();
      // Semak langganan sebenar selepas app dipaparkan
      refreshTier().then(applyTier);
      loadProducts().then(setProducts);
    })();
    return listenPurchases((tr) => {
      applyTier(tr);
      if (tr !== 'free') {
        setPaywall(null);
        flash(`Terima kasih! ${TIER_LABEL[tr]} kini aktif`);
      }
    });
  }, []);

  const switchProfile = async (id) => {
    if (id === profiles.active) return;
    const next = { ...profiles, active: id };
    setProfiles(next);
    saveProfiles(next);
    await openProfile(id);
  };
  const addSpouse = async () => {
    if (limits.profiles < 2) return openPaywall('profiles');
    const next = { ...addSecondProfile(profiles), active: 'p2' };
    setProfiles(next);
    saveProfiles(next);
    await openProfile('p2');
    flash('Profil Pasangan dibuka. Kiraan dan resit diasingkan.');
  };

  const openPaywall = (reason, onUnlocked) => setPaywall({ reason, onUnlocked });
  const grantPdfReward = async () => {
    const r = await showRewardedAd();
    if (r === 'closed') {
      flash('Tonton iklan hingga habis untuk membuka PDF');
      return;
    }
    // Jika iklan tidak tersedia (tiada liputan / internet), PDF tetap dibuka kali ini
    const next = { ...pdfRewards, [receiptYear]: (pdfRewards[receiptYear] || 0) + 1 };
    setPdfRewards(next);
    AsyncStorage.setItem(REWARD_KEY, JSON.stringify(next)).catch(() => {});
    const after = paywall?.onUnlocked;
    setPaywall(null);
    after && after();
  };
  useEffect(() => {
    if (loaded) saveProfileDebounced(profile);
  }, [profile, loaded]);

  const set = (key) => (value) => setProfile((p) => ({ ...p, [key]: value }));
  const P = profile;
  // Resit tahun dipilih mengatasi nilai manual bagi kategori yang sama
  const M = useMemo(() => mergeReceiptInputs(P, receipts, receiptYear), [P, receipts, receiptYear]);
  const locked = M.locked;
  const openFolder = (key) => {
    setFolder(key);
    setTab('resit');
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  // Simpan pelepasan manual tanpa menimpa nilai asal dengan jumlah resit
  const setReliefs = (v) =>
    setProfile((p) => {
      const next = { ...v };
      for (const k of Object.keys(locked)) {
        if (p.reliefs && k in p.reliefs) next[k] = p.reliefs[k];
        else delete next[k];
      }
      return { ...p, reliefs: next };
    });

  const tax = useMemo(
    () =>
      annualTax({
        monthlyGross: num(P.gross),
        bonus: num(P.bonus),
        spouseNoIncome: P.spouse,
        childrenUnder18: num(P.children),
        lifeInsurance: num(M.life),
        reliefInputs: M.reliefs,
        zakatPaid: num(M.zakatPaid),
        age60: P.age60,
        pcbPaid: num(P.pcbPaid),
      }),
    [P.gross, P.bonus, P.spouse, P.children, M, P.age60, P.pcbPaid]
  );
  // Cukai tanpa pelepasan tambahan, untuk paparan "Jimat RMx"
  const saved = useMemo(() => {
    const base = annualTax({
      monthlyGross: num(P.gross),
      bonus: num(P.bonus),
      spouseNoIncome: P.spouse,
      childrenUnder18: num(P.children),
      lifeInsurance: num(M.life),
      zakatPaid: num(M.zakatPaid),
      age60: P.age60,
    });
    return Math.max(0, Math.round((base.taxPayable - tax.taxPayable) * 100) / 100);
  }, [P.gross, P.bonus, P.spouse, P.children, M, P.age60, tax.taxPayable]);

  const onReset = async () => {
    setProfile(await resetProfile());
    flash('Nilai asal dipulihkan');
  };

  const s = makeStyles(t);

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <StatusBar style="auto" />
      <View style={s.header}>
        <Image source={require('./assets/icon.png')} style={s.logo} accessibilityIgnoresInvertColors />
        <View style={{ flex: 1 }}>
          <Text style={s.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>KIRA CUKAI</Text>
          <Text style={s.subtitle} numberOfLines={1}>
            Tahun taksiran {receiptYear}
          </Text>
        </View>
        <PressableScale
          onPress={() => openPaywall(null)}
          style={[s.helpBtn, tier !== 'free' && { width: undefined, paddingHorizontal: 10 }]}
          hitSlop={6}
          accessibilityLabel={tier === 'free' ? 'Langganan' : `Langganan ${TIER_LABEL[tier]}`}
        >
          {tier === 'free' ? (
            <Ionicons name="diamond-outline" size={17} color={t.accent} />
          ) : (
            <Text style={{ color: t.accent, fontWeight: '800', fontSize: 12 }}>{TIER_LABEL[tier]}</Text>
          )}
        </PressableScale>
        <PressableScale onPress={() => setHelpOpen(true)} style={s.helpBtn} hitSlop={6} accessibilityLabel="Panduan">
          <Ionicons name="help" size={18} color={t.accent} />
        </PressableScale>
      </View>

      {limits.profiles > 1 && (
        <View style={s.profileRow} accessibilityRole="tablist">
          {profiles.list.slice(0, limits.profiles).map((p) => {
            const on = p.id === profiles.active;
            return (
              <Pressable
                key={p.id}
                onPress={() => switchProfile(p.id)}
                style={[s.profileChip, on && { backgroundColor: t.accent, borderColor: t.accent }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Profil ${p.name}`}
              >
                <Ionicons name={p.id === 'p1' ? 'person-outline' : 'heart-outline'} size={14} color={on ? t.accentText : t.accent} />
                <Text style={{ color: on ? t.accentText : t.text, fontWeight: '700', fontSize: 13 }}>{p.name}</Text>
              </Pressable>
            );
          })}
          {profiles.list.length < 2 && (
            <Pressable onPress={addSpouse} style={s.profileChip} accessibilityRole="button" accessibilityLabel="Tambah profil pasangan">
              <Ionicons name="add" size={14} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>Pasangan</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={{ paddingHorizontal: 16 }}>
        <TabBar tabs={TABS} value={tab} onChange={(k) => { setFolder(null); setTab(k); }} t={t} />
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {/* key={tab} memaksa kandungan dipasang semula supaya animasi masuk berulang setiap kali tukar tab */}
        <View key={tab}>
          {tab === 'cukai' && (
            <>
              <FadeIn delay={40}>
                <View style={s.hero}>
                  <View style={s.heroTop}>
                    <Text style={s.heroLabel}>Cukai setahun anggaran</Text>
                    <View style={s.bandPill}>
                      <Text style={s.bandText}>Kurungan {Math.round(marginalRate(tax.chargeable) * 100)}%</Text>
                    </View>
                  </View>
                  <AnimatedNumber value={tax.taxPayable} format={rm} style={s.heroValue} />
                  <Text style={s.heroSub}>
                    {tax.taxPayable > 0 && tax.monthlyEstimate === 0
                      ? 'PCB tidak dipotong (bawah RM10 sebulan)'
                      : `≈ ${rm(tax.monthlyEstimate)}/bulan`}
                    {'  ·  '}Kadar efektif {tax.effectiveRate}%
                  </Text>

                  <View style={s.heroDivider} />
                  <Text style={s.heroCaption}>Pendapatan setahun {rm(tax.annualGross)}</Text>
                  <BreakdownBar
                    segments={[
                      { key: 'relief', value: Math.min(tax.totalReliefs, tax.annualGross), color: SEG.net },
                      { key: 'charge', value: tax.chargeable, color: SEG.perkeso },
                    ]}
                    total={tax.annualGross}
                    trackColor={t.heroTrack}
                  />
                  <Legend
                    segments={[
                      { key: 'relief', label: 'Pelepasan', value: Math.min(tax.totalReliefs, tax.annualGross), color: SEG.net },
                      { key: 'charge', label: 'Bercukai', value: tax.chargeable, color: SEG.perkeso },
                    ]}
                    color={t.heroText}
                    mutedColor={t.heroMuted}
                  />

                  {num(P.pcbPaid) > 0 && tax.balance !== 0 ? (
                    <View style={[s.heroStatus, { backgroundColor: tax.balance < 0 ? SEG.net : SEG.perkeso }]}>
                      <Ionicons name={tax.balance < 0 ? 'arrow-down-circle' : 'alert-circle'} size={20} color={tax.balance < 0 ? '#04342C' : '#412402'} />
                      <Text style={[s.heroStatusText, { color: tax.balance < 0 ? '#04342C' : '#412402' }]}>
                        {tax.balance < 0 ? 'Anggaran bayaran balik' : 'Anggaran perlu bayar'}
                      </Text>
                      <Text style={[s.heroStatusValue, { color: tax.balance < 0 ? '#04342C' : '#412402' }]}>{rm(Math.abs(tax.balance))}</Text>
                    </View>
                  ) : (
                    <View style={[s.heroStatus, { backgroundColor: t.heroTrack }]}>
                      <Ionicons name="document-text-outline" size={18} color={t.heroMuted} />
                      <Text style={[s.heroStatusText, { color: t.heroMuted, fontWeight: '600' }]}>
                        Isi PCB dari Borang EA untuk lihat bayaran balik
                      </Text>
                    </View>
                  )}

                  {(saved > 0 || Object.keys(locked).length > 0) && (
                    <View style={s.heroFoot}>
                      {saved > 0 && (
                        <View style={s.heroFootItem}>
                          <Ionicons name="sparkles" size={13} color={SEG.net} />
                          <Text style={s.heroFootText}>Jimat {rm(saved)} dengan pelepasan</Text>
                        </View>
                      )}
                      {Object.keys(locked).length > 0 && (
                        <View style={s.heroFootItem}>
                          <Ionicons name="receipt-outline" size={13} color={t.heroMuted} />
                          <Text style={s.heroFootText}>Termasuk resit {receiptYear}</Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              </FadeIn>

              <FadeIn delay={100}>
                <SectionHeader icon="cash-outline" title="Pendapatan" t={t} first />
                <MoneyField label="Gaji kasar bulanan" value={P.gross} onChange={set('gross')} t={t} />
                <MoneyField label="Bonus / pendapatan lain setahun" value={P.bonus} onChange={set('bonus')} t={t} />
                <Segmented
                  options={[
                    { key: 'bawah', label: 'Bawah 60 tahun' },
                    { key: '60', label: '60 tahun ke atas' },
                  ]}
                  value={P.age60 ? '60' : 'bawah'}
                  onChange={(k) => set('age60')(k === '60')}
                  t={t}
                />

                <SectionHeader icon="pricetags-outline" title="Pelepasan" t={t} />
                <ToggleRow icon="people-outline" label="Pasangan tiada pendapatan" value={P.spouse} onChange={set('spouse')} t={t} />
                <Stepper label="Anak bawah 18 tahun" value={P.children} onChange={set('children')} t={t} />
                {locked.life ? (
                  <LockedField label="Insurans hayat / takaful setahun" total={locked.life.total} count={locked.life.count} onPress={() => openFolder('life')} t={t} />
                ) : (
                  <MoneyField label="Insurans hayat / takaful setahun" value={P.life} onChange={set('life')} t={t} />
                )}
                <ReliefAccordion values={M.reliefs} onChange={setReliefs} locked={locked} onOpenReceipts={openFolder} t={t} />

                <SectionHeader icon="receipt-outline" title="Rebat & PCB" t={t} />
                {locked.zakat ? (
                  <LockedField label="Zakat dibayar setahun" total={locked.zakat.total} count={locked.zakat.count} onPress={() => openFolder('zakat')} t={t} />
                ) : (
                  <MoneyField label="Zakat dibayar setahun" value={P.zakatPaid} onChange={set('zakatPaid')} t={t} />
                )}
                <MoneyField
                  label="PCB sudah dipotong tahun ini (Borang EA / e-Data PCB)"
                  value={P.pcbPaid}
                  onChange={set('pcbPaid')}
                  t={t}
                />
                {num(P.pcbPaid) > 0 &&
                  (tax.balance > 0 ? (
                    <StatusBanner
                      tone="warn"
                      icon="alert-circle-outline"
                      title="Anggaran perlu bayar lagi"
                      value={rm(tax.balance)}
                      hint="Bayar sebelum tarikh akhir e-Filing untuk elak penalti"
                      t={t}
                    />
                  ) : tax.balance < 0 ? (
                    <StatusBanner
                      tone="good"
                      icon="checkmark-circle-outline"
                      title="Anggaran bayaran balik"
                      value={rm(-tax.balance)}
                      hint="LHDN memulangkan lebihan selepas e-Filing diproses"
                      t={t}
                    />
                  ) : (
                    <StatusBanner tone="info" icon="checkmark-done-outline" title="PCB sepadan dengan cukai" value={rm(0)} t={t} />
                  ))}
              </FadeIn>

              <FadeIn delay={160}>
                <Card title="Ringkasan pengiraan" t={t}>
                  <Row k="Pendapatan kasar" v={rm(tax.annualGross)} t={t} />
                  <Pressable
                    onPress={() => setShowReliefs((v) => !v)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: showReliefs }}
                  >
                    <Row k={showReliefs ? 'Jumlah pelepasan ▴' : 'Jumlah pelepasan ▾'} v={'− ' + rm(tax.totalReliefs)} t={t} />
                  </Pressable>
                  {showReliefs && (
                    <View style={s.subList}>
                      <Row sub k="Individu" v={rm(tax.reliefs.individual)} t={t} />
                      {tax.reliefs.spouse > 0 && <Row sub k="Pasangan" v={rm(tax.reliefs.spouse)} t={t} />}
                      {tax.reliefs.children > 0 && <Row sub k="Anak bawah 18" v={rm(tax.reliefs.children)} t={t} />}
                      <Row sub k="KWSP" v={rm(tax.reliefs.epf)} t={t} />
                      {tax.reliefs.lifeInsurance > 0 && <Row sub k="Insurans hayat" v={rm(tax.reliefs.lifeInsurance)} t={t} />}
                      <Row sub k="PERKESO + SIP" v={rm(tax.reliefs.socsoEis)} t={t} />
                      {tax.catalog.items
                        .filter((x) => x.claim > 0)
                        .map((x) => (
                          <Row sub key={x.key} k={x.label} v={rm(x.claim)} t={t} />
                        ))}
                    </View>
                  )}
                  <Row k="Pendapatan bercukai" v={rm(tax.chargeable)} t={t} />
                  <Row k="Cukai sebelum rebat" v={rm(tax.taxBeforeRebate)} t={t} />
                  {tax.rebate > 0 && <Row k="Rebat individu" v={'− ' + rm(tax.rebate)} t={t} />}
                  {tax.zakatRebate > 0 && <Row k="Rebat zakat" v={'− ' + rm(tax.zakatRebate)} t={t} />}
                  <Row k="Cukai perlu dibayar" v={rm(tax.taxPayable)} t={t} bold />
                  {num(P.pcbPaid) > 0 && (
                    <>
                      <Row k="PCB sudah dipotong" v={'− ' + rm(tax.pcbPaid)} t={t} />
                      <Row k={tax.balance < 0 ? 'Bayaran balik' : 'Baki perlu dibayar'} v={rm(Math.abs(tax.balance))} t={t} bold />
                    </>
                  )}
                </Card>
                <Pressable onPress={onReset} style={s.resetLink} accessibilityRole="button" accessibilityLabel="Set semula">
                  <Ionicons name="refresh" size={14} color={t.muted} />
                  <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>Set semula semua nilai</Text>
                </Pressable>
              </FadeIn>
            </>
          )}

          {tab === 'resit' && (
            <ReceiptsTab
              receipts={receipts}
              setReceipts={setReceipts}
              year={receiptYear}
              setYear={setReceiptYear}
              folder={folder}
              setFolder={setFolder}
              flash={flash}
              heroStyle={s}
              tier={tier}
              onPaywall={openPaywall}
              pdfRewards={pdfRewards}
              ownerName={P.ownerName || ''}
              setOwnerName={set('ownerName')}
              t={t}
            />
          )}

        </View>

        <View style={s.disclaimer}>
          <Pressable
            onPress={() => setNotesOpen((v) => !v)}
            style={s.notesToggle}
            accessibilityRole="button"
            accessibilityState={{ expanded: notesOpen }}
          >
            <Text style={s.notesToggleText}>Anggaran sahaja · Sumber & penafian</Text>
            <Ionicons name={notesOpen ? 'chevron-up' : 'chevron-forward'} size={14} color={t.muted} />
          </Pressable>
          {notesOpen && (
            <FadeIn>
              <Text style={s.note}>
                Anggaran cukai pendapatan individu pemastautin sahaja. Bukan nasihat cukai dan tidak berkaitan dengan LHDN.
                Jumlah muktamad ialah yang dikira dalam e-Filing (MyTax). Kadar disemak {fmtDate(RATES.lastVerified)}.
              </Text>
              {RATES.sources.map((src) => (
                <Text key={src.url} style={s.link} onPress={() => Linking.openURL(src.url)}>
                  {src.label}
                </Text>
              ))}
            </FadeIn>
          )}
        </View>
      </ScrollView>

      {!!toast && (
        <FadeIn key={toast.id} style={s.toast}>
          <Ionicons name={toast.action ? 'trash-outline' : 'checkmark-circle'} size={18} color={t.heroText} />
          <Text style={[s.toastText, { flex: 1 }]}>{toast.msg}</Text>
          {!!toast.action && (
            <Pressable
              onPress={() => {
                clearTimeout(toastTimer.current);
                setToast(null);
                toast.action.onPress();
              }}
              style={s.toastAction}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={s.toastActionText}>{toast.action.label}</Text>
            </Pressable>
          )}
        </FadeIn>
      )}
      <HelpSheet visible={helpOpen} onClose={() => setHelpOpen(false)} content={HELP[tab]} t={t} />
      <Paywall
        visible={!!paywall}
        reason={paywall?.reason}
        tier={tier}
        products={products}
        onClose={() => setPaywall(null)}
        onTier={applyTier}
        onReward={grantPdfReward}
        flash={flash}
        t={t}
      />
      <AdBanner hidden={!limits.ads} />
    </SafeAreaView>
  );
}

const REWARD_KEY = 'kiragaji.pdfreward.v1';

const makeStyles = (t) =>
  StyleSheet.create({
    profileRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 10 },
    profileChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: t.line, backgroundColor: t.card, borderRadius: 999, paddingHorizontal: 12, minHeight: 36 },
    screen: { flex: 1, backgroundColor: t.bg },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
    title: { fontSize: 22, fontWeight: '800', color: t.text, letterSpacing: 0.8 },
    logo: { width: 40, height: 40, borderRadius: 12, marginRight: 12 },
    heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    bandPill: { borderWidth: 1, borderColor: t.heroTrack, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
    bandText: { color: t.heroMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
    heroDivider: { height: 1, backgroundColor: t.heroTrack, marginVertical: 14 },
    heroCaption: { color: t.heroMuted, fontSize: 12, fontWeight: '600', marginBottom: 2 },
    heroStatus: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11, marginTop: 14 },
    heroStatusText: { flex: 1, fontSize: 13, fontWeight: '700' },
    heroStatusValue: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
    heroFoot: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 12 },
    heroFootItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    heroFootText: { color: t.heroMuted, fontSize: 12, fontWeight: '600' },
    subtitle: { fontSize: 12, color: t.muted, marginTop: 2 },
    subList: { paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: t.line, marginLeft: 4, marginBottom: 4 },
    helpBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
    body: { padding: 16, paddingBottom: 96 },
    hero: {
      backgroundColor: t.hero,
      borderRadius: 24,
      padding: 20,
      marginBottom: 12,
      shadowColor: t.shadow,
      shadowOpacity: 0.25,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 6,
    },
    heroLabel: { color: t.heroMuted, fontSize: 13, fontWeight: '600' },
    heroValue: { color: t.heroText, fontSize: 38, fontWeight: '800', marginTop: 4, letterSpacing: -1, fontVariant: ['tabular-nums'] },
    heroSub: { color: t.heroMuted, fontSize: 13, lineHeight: 19, marginTop: 4 },
    heroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
    chip: { backgroundColor: t.heroTrack, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
    chipText: { color: t.heroText, fontSize: 12, fontWeight: '600' },
    resetLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, marginTop: 4 },
    note: { color: t.muted, fontSize: 12, lineHeight: 18, marginTop: 10 },
    disclaimer: { marginTop: 24, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 4 },
    notesToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
    notesToggleText: { color: t.muted, fontSize: 12, fontWeight: '600' },
    link: { color: t.accent, fontSize: 12, marginTop: 6 },
    toast: {
      position: 'absolute',
      left: 16,
      right: 16,
      bottom: 72,
      backgroundColor: t.hero,
      borderRadius: 14,
      paddingVertical: 12,
      paddingHorizontal: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    toastText: { color: t.heroText, fontWeight: '600' },
    toastAction: { paddingHorizontal: 10, minHeight: 32, justifyContent: 'center' },
    toastActionText: { color: '#FAC775', fontWeight: '800', fontSize: 14, letterSpacing: 0.3 },
  });

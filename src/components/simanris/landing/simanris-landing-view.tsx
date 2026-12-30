"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { Menu, Moon, Sun, X } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { getUser } from "@/features/authSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import { setSimanrisActorHeaders, simanrisApi } from "../lib/simanrisApi";
import { greetingName } from "../layout/greetingName";
import { WorkspaceMenu } from "../layout/WorkspaceMenu";
import type { SimanrisPublicSummary, SimanrisWorkspace } from "../types";
import "./simanris-landing.css";

const THEME_KEY = "simanris-landing-theme";
const HIGH_MIN = 16;
const FUNCTIONS = ["Tata Usaha", "Infokom", "Pemeriksaan", "Penindakan", "Pengujian"];
const LINKS = [
  { href: "#alur", label: "Alur usulan" },
  { href: "#matriks", label: "Matriks risiko" },
  { href: "#data", label: "Data" },
];

/** Matriks resmi 2026 (config/simanris.php): baris = kemungkinan 1–5, kolom = dampak 1–5. */
const MATRIX = [
  [1, 3, 5, 8, 12],
  [2, 7, 11, 13, 16],
  [4, 10, 14, 17, 21],
  [6, 12, 16, 19, 23],
  [9, 15, 18, 22, 25],
];

const STEPS = [
  { status: "Dikirim", title: "Pegawai menulis", hint: "Risiko dan penyebabnya" },
  { status: "Diajukan", title: "PIC Fungsi merapikan", hint: "Uraian dan data dukung" },
  { status: "Pending", title: "Katim menyetujui", hint: "Semua Katim di fungsi itu" },
  { status: "Diusulkan", title: "Dibahas di rapat", hint: "Hasilnya dicatat di notulensi" },
  { status: "Disetujui", title: "Level ditetapkan", hint: "16 ke atas naik ke tingkat Balai" },
];
const STEP_MS = 4200;

function Words({ text, from = 0 }: { text: string; from?: number }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <span key={i}>
          <span className="sl-word">
            <i style={{ animationDelay: `${0.1 + (from + i) * 0.07}s` }}>{word}</i>
          </span>{" "}
        </span>
      ))}
    </>
  );
}

/** Contoh satu usulan yang bertambah lengkap di tiap tahap. Berjalan sendiri sampai pengunjung memilih tahapnya. */
function ProposalJourney() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(false);
  const running = auto && visible && !reduced;

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(timer);
  }, [running, step]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 25%"] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [90, 0]);

  return (
    <div className="sl-panel" ref={ref}>
      <span className="sl-mark" aria-hidden="true">{step + 1}</span>
      <motion.div className="sl-win" style={{ y }}>
        <div className="sl-steps" role="tablist" aria-label="Tahap usulan risiko">
          <div className="sl-win-h">Perjalanan satu usulan</div>
          {STEPS.map((s, i) => (
            <button
              key={s.status}
              type="button"
              role="tab"
              aria-selected={step === i}
              data-auto={running}
              className="sl-step"
              onClick={() => {
                setAuto(false);
                setStep(i);
              }}
            >
              <b>{s.title}</b>
              <span>{s.hint}</span>
              <u />
            </button>
          ))}
        </div>
        <div>
          <div className="sl-win-h">
            Usulan Risiko <small>Contoh tampilan</small>
          </div>
          <div className="sl-detail" role="tabpanel">
            <span className={`sl-status ${step === 4 ? "ok" : ""}`}>{STEPS[step].status}</span>
            <p className="sl-title">Suhu lemari penyimpanan sampel tidak stabil</p>
            <dl style={{ marginTop: 16 }}>
              <div className="sl-row"><dt>Penyebab</dt><dd>Listrik padam dan genset terlambat menyala</dd></div>
              {step >= 1 && <div className="sl-row"><dt>Data dukung</dt><dd>Catatan suhu harian</dd></div>}
              {step >= 2 && (
                <div className="sl-row">
                  <dt>Persetujuan</dt>
                  <dd>
                    <span className="sl-ok">Katim 1 setuju</span>, {step === 2 ? "Katim 2 belum menjawab" : <span className="sl-ok">Katim 2 setuju</span>}
                  </dd>
                </div>
              )}
              {step >= 3 && <div className="sl-row"><dt>Rapat</dt><dd>{step === 3 ? "Menunggu hasil rapat" : "Notulensi terlampir"}</dd></div>}
              {step >= 4 && <div className="sl-row"><dt>Level inheren</dt><dd><span className="sl-lv">17</span>{" "}Menjadi risiko tingkat Balai</dd></div>}
            </dl>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function RiskMatrix() {
  const [pick, setPick] = useState({ l: 3, i: 4 });
  const level = MATRIX[pick.l - 1][pick.i - 1];
  const high = level >= HIGH_MIN;

  return (
    <div className="sl-wrap sl-mx">
      <div>
        <h2 className="sl-h2">
          <span>Pilih kemungkinan dan dampaknya,</span> <span className="sl-soft">levelnya langsung keluar.</span>
        </h2>
        <p>Levelnya mengikuti matriks resmi 5×5, jadi semua fungsi menilai dengan ukuran yang sama. Coba klik salah satu kotak.</p>
        <div className="sl-read" aria-live="polite">
          <strong>Level {level}</strong>
          <span>
            Kemungkinan {pick.l}, dampak {pick.i}. {high ? "Naik menjadi risiko tingkat Balai dan pengendaliannya diuji." : "Dikelola oleh fungsi masing-masing."}
          </span>
        </div>
      </div>
      <div>
        <div className="sl-grid">
          {[5, 4, 3, 2, 1].map((l) => [
            <em key={`k${l}`}>{l}</em>,
            ...MATRIX[l - 1].map((value, index) => {
              const i = index + 1;
              return (
                <button
                  key={`${l}-${i}`}
                  type="button"
                  aria-pressed={pick.l === l && pick.i === i}
                  aria-label={`Kemungkinan ${l}, dampak ${i}, level ${value}`}
                  className={`sl-cell ${value >= HIGH_MIN ? "hi" : ""}`}
                  style={value >= HIGH_MIN ? undefined : { background: `rgba(var(--cell), ${0.07 + value * 0.022})` }}
                  onClick={() => setPick({ l, i })}
                >
                  {value}
                </button>
              );
            }),
          ])}
          <em />
          {[1, 2, 3, 4, 5].map((i) => <em key={`d${i}`}>{i}</em>)}
        </div>
        <div className="sl-axis"><span>Tegak: kemungkinan</span><span>Mendatar: dampak</span></div>
      </div>
    </div>
  );
}

/** Data terpublikasi: satu titik = satu risiko. Hanya angka asli dari server, tanpa angka pengganti. */
function RiskDots({ summary, failed, onRetry }: { summary: SimanrisPublicSummary | null; failed: boolean; onRetry: () => void }) {
  const [after, setAfter] = useState(false);
  const total = summary?.total_records ?? 0;
  const high = after ? (summary?.residual_high ?? 0) : (summary?.inherent_high ?? 0);

  return (
    <div className="sl-wrap">
      <div className="sl-data-h">
        <h2 className="sl-h2">
          {total > 0 ? (
            <>
              <span>{total} risiko tercatat,</span>
              <span className="sl-soft">{high} bertingkat tinggi.</span>
            </>
          ) : (
            <>
              <span>Risiko yang tercatat,</span>
              <span className="sl-soft">terlihat satu per satu.</span>
            </>
          )}
        </h2>
        {total > 0 && (
          <div className="sl-switch" role="group" aria-label="Bandingkan level risiko">
            <button type="button" aria-pressed={!after} onClick={() => setAfter(false)}>Sebelum pengendalian</button>
            <button type="button" aria-pressed={after} onClick={() => setAfter(true)}>Sesudah pengendalian</button>
          </div>
        )}
      </div>
      {total > 0 && (
        <div className="sl-dots" role="img" aria-label={`${high} dari ${total} risiko bertingkat tinggi`}>
          {Array.from({ length: total }, (_, n) => <i key={n} className={n < high ? "on" : ""} style={{ transitionDelay: `${Math.min(n, 60) * 9}ms` }} />)}
        </div>
      )}
      <p className="sl-note">
        {total > 0 ? (
          `Satu titik mewakili satu risiko. Data ${summary?.period?.period_name ?? "periode aktif"} dari ${summary?.functions_count} fungsi.`
        ) : failed ? (
          <>Data belum bisa dimuat dari server. <button type="button" onClick={onRetry}>Muat ulang</button></>
        ) : summary ? (
          "Belum ada data risiko yang dipublikasikan."
        ) : (
          "Memuat data…"
        )}
      </p>
    </div>
  );
}

/** Landing publik SIMANRIS (/simanris). */
export function SimanrisLandingView() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((state: RootState) => state.auth);
  const [summary, setSummary] = useState<SimanrisPublicSummary | null>(null);
  const [workspaces, setWorkspaces] = useState<SimanrisWorkspace[]>([]);
  const [failed, setFailed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    if (!user) {
      setWorkspaces([]);
      void dispatch(getUser());
      return;
    }
    setSimanrisActorHeaders({ id: user.id ?? null, name: user.name ?? null, email: user.email ?? null });
    let alive = true;
    // Gagal dimuat: tombol masuk tetap tautan biasa, dan pilihan peran muncul setelah masuk.
    simanrisApi.getMe().then((me) => alive && setWorkspaces(me.workspaces ?? [])).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [dispatch, user]);
  const multiRole = Boolean(user) && workspaces.length > 1;

  const load = () => {
    setFailed(false);
    simanrisApi.getPublicSummary().then(setSummary).catch(() => setFailed(true));
  };
  useEffect(load, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem(THEME_KEY) === "light") setTheme("light");
    } catch {
      // Penyimpanan browser diblokir: pakai tema bawaan.
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Pilihan hanya berlaku sampai halaman ditutup.
    }
  };

  return (
    <div className="sl" data-theme={theme}>
      <header className="sl-nav" data-scrolled={scrolled || menuOpen}>
        <div className="sl-nav-in">
          <Link href="/simanris" className="sl-brand">
            <span><Image src="/assets/images/bpom_without_label.webp" alt="" width={24} height={28} priority /></span>
            <span>SIMANRIS</span>
          </Link>
          <nav className="sl-links" aria-label="Bagian halaman">
            {LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            <Link href="/">Portal Percepat</Link>
          </nav>
          <div className="sl-nav-act">
            <button type="button" className="sl-icon" onClick={toggleTheme} aria-label={theme === "dark" ? "Pakai tema terang" : "Pakai tema gelap"}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {user && <span className="sl-hai">Hai, {user.call_name?.trim() || greetingName(user.name ?? null)}</span>}
            {multiRole ? (
              <WorkspaceMenu workspaces={workspaces} buttonClassName="sl-btn cursor-pointer" panelClassName="-right-11 min-[861px]:right-0">
                Masuk<span className="sl-wide">&nbsp;ke Sistem</span>
              </WorkspaceMenu>
            ) : (
              <Link href="/simanris/dashboard" className="sl-btn">{user ? <><span className="sl-wide">Buka&nbsp;</span>Dashboard</> : "Masuk"}</Link>
            )}
            <button type="button" className="sl-icon sl-menu" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label={menuOpen ? "Tutup menu" : "Buka menu"}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="sl-drawer" aria-label="Menu">
            {LINKS.map((l) => <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)}>{l.label}</a>)}
            <Link href="/">Portal Percepat</Link>
          </nav>
        )}
      </header>

      <main>
        <section className="sl-hero">
          <div className="sl-glow" aria-hidden="true"><i /><i /></div>
          <div className="sl-wrap" style={{ position: "relative" }}>
            {summary?.period && (
              <span className="sl-pill"><b>{summary.period.period_name}</b> {summary.total_records} risiko tercatat</span>
            )}
            <h1 className="sl-h1">
              <span><Words text="Risiko dikenali lebih awal," /></span>
              <span className="sl-soft"><Words text="dikendalikan bersama." from={4} /></span>
            </h1>
            <p className="sl-lead">
              SIMANRIS mencatat risiko dari setiap fungsi di BBPOM di Mataram, membawanya sampai disetujui, lalu menguji pengendaliannya.
            </p>
            <div className="sl-cta">
              {multiRole ? (
                <WorkspaceMenu
                  workspaces={workspaces}
                  className="max-[480px]:w-full"
                  buttonClassName="sl-btn big cursor-pointer"
                  panelClassName="inset-x-0 mx-auto min-[481px]:right-auto"
                >
                  Masuk ke Sistem
                </WorkspaceMenu>
              ) : (
                <Link href="/simanris/dashboard" className="sl-btn big">Buka Dashboard</Link>
              )}
              <Link href="/simanris/usulan-risiko" className="sl-btn big line">Usulkan risiko</Link>
            </div>
          </div>
          <div className="sl-marquee" aria-label={`Dipakai oleh fungsi ${FUNCTIONS.join(", ")}`}>
            <div aria-hidden="true">
              {Array.from({ length: 4 }, () => FUNCTIONS).flat().map((name, i) => <span key={i}>{name}</span>)}
            </div>
          </div>
          <div className="sl-wrap" id="alur" style={{ scrollMarginTop: 90 }}><ProposalJourney /></div>
        </section>

        <section className="sl-sec" id="matriks"><RiskMatrix /></section>
        <section className="sl-sec" id="data"><RiskDots summary={summary} failed={failed} onRetry={load} /></section>

        <section className="sl-wrap">
          <div className="sl-end">
            <div>
              <h2 className="sl-h2"><span>Menemukan risiko</span><span className="sl-soft">di pekerjaan Anda?</span></h2>
              <div className="sl-cta">
                <Link href="/simanris/usulan-risiko" className="sl-btn big">Usulkan risiko</Link>
                <Link href="/simanris/survei" className="sl-btn big line">Isi Survei MR</Link>
              </div>
            </div>
            <Image src="/assets/images/inges-simanris.png" alt="Si Inges, maskot BBPOM di Mataram" width={764} height={1024} />
          </div>
        </section>
      </main>

      <footer className="sl-wrap">
        <div className="sl-foot">
          <div>
            <h3>SIMANRIS</h3>
            <p>Sistem Informasi Manajemen Risiko Balai Besar Pengawas Obat dan Makanan di Mataram. Bagian dari ekosistem layanan PERCEPAT.</p>
          </div>
          <div>
            <h3>Kantor</h3>
            <p>Jl. Cendrawasih No. 8, Karang Taliwang, Kec. Cakranegara, Kota Mataram, Nusa Tenggara Barat 83239</p>
            <p>(0370) 621926, bpom_mataram@pom.go.id</p>
          </div>
          <div>
            <h3>Menu</h3>
            <Link href="/simanris/dashboard">Dashboard</Link>
            <Link href="/simanris/usulan-risiko">Usulan Risiko</Link>
            <Link href="/simanris/survei">Survei MR</Link>
            <Link href="/">Portal Percepat</Link>
          </div>
        </div>
        <p className="sl-copy">© 2026 Balai Besar Pengawas Obat dan Makanan di Mataram</p>
      </footer>
    </div>
  );
}

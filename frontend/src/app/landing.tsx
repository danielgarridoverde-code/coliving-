'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, BedDouble, Sparkles, FileCheck2, MapPin, Wifi, ShieldCheck, X } from 'lucide-react';
import { LoloLogo } from '@/components/brand/lolo-logo';

const BLUE = '#0071E3';
const INK = '#1D1D1F';
const FONT = '-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",Roboto,sans-serif';
// Curado (2026-08-02): se lidera con las mejores HABITACIONES amuebladas y las
// amenidades; se omiten fotos débiles (pasillo vacío space-4) y duplicados
// (space-5≈2, space-14≈13), y se relega el baño al final — antes la galería
// mostraba demasiados baños y hasta destacaba uno. Orden = de más fuerte a apoyo.
const PHOTOS = [
  '/spaces/space-15.jpg', // habitación luminosa con TV
  '/spaces/space-9.jpg',  // habitación con escritorio, luz cálida
  '/spaces/space-8.jpg',  // habitación amueblada
  '/spaces/space-13.jpg', // habitación cálida
  '/spaces/space-10.jpg', // habitación con clóset
  '/spaces/space-11.jpg', // habitación amplia
  '/spaces/space-12.jpg', // habitación
  '/spaces/space-7.jpg',  // habitación
  '/spaces/space-6.jpg',  // escaleras y descanso con arte
  '/spaces/space-2.jpg',  // lavandería + zona de estar
  '/spaces/space-3.jpg',  // baño (uno, al final)
];
const ROW_A = PHOTOS.slice(0, 6);
const ROW_B = PHOTOS.slice(6);

/* Text reveal — content stays visible; motion only enhances. */
function Reveal({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: React.CSSProperties }) {
  return (
    <motion.div initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }} style={style}>
      {children}
    </motion.div>
  );
}

/* Infinite auto-scrolling photo row — always moving, always visible. */
function Marquee({ photos, reverse, onOpen }: { photos: string[]; reverse?: boolean; onOpen: (s: string) => void }) {
  const loop = [...photos, ...photos];
  return (
    <div className="mq-wrap">
      <div className={`mq-track ${reverse ? 'mq-rev' : ''}`}>
        {loop.map((src, i) => (
          <button key={i} onClick={() => onOpen(src)} className="mq-card" aria-label="Ver espacio">
            <img src={src} alt="Espacio LoLô" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Landing() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, 130]);
  const [lightbox, setLightbox] = useState<string | null>(null);

  return (
    <main style={{ fontFamily: FONT, color: INK, background: '#fff', overflowX: 'hidden' }}>
      <style>{CSS}</style>

      {/* NAV */}
      <nav className="nav">
        <Link href="/" aria-label="LoLô" style={{ display: 'flex', alignItems: 'center' }}><LoloLogo width={76} /></Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(8px,3vw,20px)' }}>
          <Link href="/login" className="nav-link">Entrar</Link>
          <Link href="/apply" className="btn-pill">Aplicar</Link>
        </div>
      </nav>

      {/* HERO */}
      <section ref={heroRef} className="hero">
        <motion.video autoPlay muted loop playsInline preload="metadata" poster="/spaces/space-8.jpg"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', scale: heroScale, opacity: 0.58 }}>
          <source src="/lolo-rooms.mp4" type="video/mp4" />
        </motion.video>
        <div className="hero-grad" />
        <motion.div style={{ position: 'relative', textAlign: 'center', padding: '0 22px', y: textY, opacity: heroOpacity }}>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="eyebrow">Co-Living · Smyrna, TN</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.08, ease: [0.22, 1, 0.36, 1] }} className="hero-h1">Tu lugar.<br />Tu gente.<br />Tu hogar.</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }} className="hero-sub">Habitaciones privadas amuebladas, servicios incluidos y una mudanza simple. Aplica online en minutos.</motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.32 }} className="hero-cta">
            <Link href="/apply" className="btn-primary">Aplicar ahora <ArrowRight size={18} /></Link>
            <a href="#espacios" className="btn-glass">Ver espacios</a>
          </motion.div>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, y: [0, 8, 0] }} transition={{ opacity: { delay: 1.2 }, y: { repeat: Infinity, duration: 1.8 } }} className="scroll-cue"><div /></motion.div>
      </section>

      {/* STATEMENT */}
      <section className="statement">
        <Reveal><h2 className="h2-big">Vivir bien no debería ser <span style={{ color: BLUE }}>complicado.</span></h2></Reveal>
        <Reveal delay={0.1}><p className="lead">Todo listo para que solo llegues: cuarto amueblado, servicios al día y una comunidad tranquila. Sin papeleos eternos, sin sorpresas.</p></Reveal>
      </section>

      {/* ESPACIOS — marquee en movimiento */}
      <section id="espacios" className="spaces">
        <div className="spaces-head">
          <Reveal><p className="kicker">Los espacios</p></Reveal>
          <Reveal delay={0.08}><h2 className="h2-big" style={{ margin: '4px 0 6px' }}>Hecho para sentirse en casa.</h2></Reveal>
          <Reveal delay={0.16}><p className="lead" style={{ margin: 0 }}>Toca cualquier foto para verla en grande.</p></Reveal>
        </div>
        <div className="marquees">
          <Marquee photos={ROW_A} onOpen={setLightbox} />
          <Marquee photos={ROW_B} reverse onOpen={setLightbox} />
        </div>
      </section>

      {/* KEN BURNS band */}
      <section className="kb-band">
        <div className="kb-img" style={{ backgroundImage: `url(/spaces/space-9.jpg)` }} />
        <div className="kb-grad" />
        <Reveal style={{ position: 'relative', zIndex: 2 }}><h2 className="kb-title">Cada detalle, pensado para ti.</h2></Reveal>
      </section>

      {/* FEATURES */}
      <section className="features">
        <div className="feat-grid">
          {[
            { icon: BedDouble, t: 'Habitación privada', d: 'Amueblada, con cama queen, closet y cerradura propia.' },
            { icon: Sparkles, t: 'Servicios incluidos', d: 'Luz, agua, internet y limpieza de áreas comunes al día.' },
            { icon: FileCheck2, t: 'Contrato en minutos', d: 'Aplica, firma tu contrato online y múdate sin fricción.' },
            { icon: Wifi, t: 'Todo conectado', d: 'Internet de alta velocidad y espacios listos para trabajar.' },
            { icon: ShieldCheck, t: 'Seguro y ordenado', d: 'Cámaras en áreas comunes y reglas claras de convivencia.' },
            { icon: MapPin, t: 'Smyrna, TN', d: 'Bien ubicado, cerca de todo lo que necesitas.' },
          ].map((f, i) => (
            <Reveal key={f.t} delay={(i % 3) * 0.07}>
              <div className="feat-card">
                <div className="feat-ic"><f.icon size={24} strokeWidth={1.9} color={BLUE} /></div>
                <h3 className="feat-t">{f.t}</h3>
                <p className="feat-d">{f.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SHOWCASE video */}
      <ShowcaseVideo />

      {/* CTA */}
      <section className="cta">
        <Reveal><h2 className="cta-h">Encuentra tu lugar.</h2></Reveal>
        <Reveal delay={0.1}><p className="cta-p">Aplica online en minutos. Te respondemos rápido.</p></Reveal>
        <Reveal delay={0.2}><Link href="/apply" className="btn-white">Aplicar ahora <ArrowRight size={19} /></Link></Reveal>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}><LoloLogo width={92} dark /></div>
        <p style={{ margin: '0 0 6px' }}>LoLô Co-Living · Smyrna, Tennessee</p>
        <p style={{ margin: 0 }}><a href="mailto:info@lolocoliving.com" className="foot-a">info@lolocoliving.com</a> · <Link href="/login" className="foot-a">Entrar</Link></p>
      </footer>

      {/* LIGHTBOX */}
      <AnimatePresence>
        {lightbox && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLightbox(null)} className="lb">
            <button onClick={() => setLightbox(null)} aria-label="Cerrar" className="lb-x"><X size={22} /></button>
            <motion.img key={lightbox} src={lightbox} alt="" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()} className="lb-img" />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function ShowcaseVideo() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.14, 1]);
  const radius = useTransform(scrollYProgress, [0, 0.5], [0, 32]);
  return (
    <section className="showcase">
      <motion.div ref={ref} className="showcase-box" style={{ borderRadius: radius }}>
        <motion.video autoPlay muted loop playsInline preload="none" poster="/spaces/space-15.jpg" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', scale }}>
          <source src="/lolo-rooms.mp4" type="video/mp4" />
        </motion.video>
        <div className="showcase-grad" />
        <Reveal style={{ position: 'absolute', left: 'clamp(20px,4vw,48px)', bottom: 'clamp(20px,4vw,44px)', right: 24, zIndex: 2 }}>
          <h2 className="showcase-t">Espacios que se sienten como en casa.</h2>
        </Reveal>
      </motion.div>
    </section>
  );
}

const CSS = `
*{-webkit-tap-highlight-color:transparent}
.nav{position:fixed;top:0;left:0;right:0;z-index:50;height:54px;display:flex;align-items:center;justify-content:space-between;padding:0 clamp(16px,5vw,40px);background:rgba(255,255,255,.72);backdrop-filter:saturate(180%) blur(20px);-webkit-backdrop-filter:saturate(180%) blur(20px);border-bottom:.5px solid rgba(0,0,0,.08)}
.nav-link{font-size:14px;font-weight:500;color:#1D1D1F;text-decoration:none}
.btn-pill{font-size:14px;font-weight:600;color:#fff;background:${BLUE};padding:8px 16px;border-radius:980px;text-decoration:none}
.hero{position:relative;height:100svh;min-height:560px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#000}
.hero-grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.42) 0%,rgba(0,0,0,.14) 42%,rgba(0,0,0,.72) 100%)}
.eyebrow{font-size:clamp(12px,3vw,16px);font-weight:600;letter-spacing:.1em;color:rgba(255,255,255,.72);text-transform:uppercase;margin:0 0 16px}
.hero-h1{font-size:clamp(44px,11vw,110px);font-weight:700;line-height:1.0;letter-spacing:-.035em;color:#fff;margin:0}
.hero-sub{font-size:clamp(16px,4vw,22px);font-weight:400;color:rgba(255,255,255,.86);max-width:540px;margin:22px auto 0;line-height:1.4}
.hero-cta{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:32px}
.btn-primary{display:inline-flex;align-items:center;gap:8px;font-size:17px;font-weight:600;color:#fff;background:${BLUE};padding:15px 30px;border-radius:980px;text-decoration:none}
.btn-glass{display:inline-flex;align-items:center;font-size:17px;font-weight:600;color:#fff;background:rgba(255,255,255,.18);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:15px 30px;border-radius:980px;text-decoration:none}
.scroll-cue{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);width:22px;height:36px;border:2px solid rgba(255,255,255,.5);border-radius:12px;display:flex;justify-content:center;padding-top:6px}
.scroll-cue>div{width:3px;height:8px;border-radius:2px;background:rgba(255,255,255,.8)}
.statement{padding:clamp(72px,14vw,150px) 24px;text-align:center;max-width:900px;margin:0 auto}
.h2-big{font-size:clamp(28px,7vw,56px);font-weight:700;line-height:1.08;letter-spacing:-.02em;margin:0}
.lead{font-size:clamp(16px,4vw,21px);color:#6E6E73;line-height:1.5;max-width:640px;margin:20px auto 0}
.kicker{font-size:13px;font-weight:700;letter-spacing:.08em;color:${BLUE};text-transform:uppercase;margin:0}
.spaces{padding:clamp(40px,8vw,70px) 0 clamp(50px,9vw,90px);background:#fafafa;overflow:hidden}
.spaces-head{max-width:1120px;margin:0 auto;padding:0 clamp(20px,6vw,40px) clamp(24px,4vw,36px)}
.marquees{display:flex;flex-direction:column;gap:16px}
.mq-wrap{overflow:hidden;width:100%}
.mq-track{display:flex;gap:16px;width:max-content;animation:mq 46s linear infinite}
.mq-rev{animation-direction:reverse}
.mq-track:hover{animation-play-state:paused}
.mq-card{flex:0 0 auto;width:clamp(240px,66vw,420px);aspect-ratio:16/10;border-radius:22px;overflow:hidden;border:none;padding:0;cursor:pointer;background:#eee;box-shadow:0 10px 34px rgba(0,0,0,.12);transition:transform .35s cubic-bezier(.22,1,.36,1)}
.mq-card:hover{transform:scale(1.03)}
.mq-card img{width:100%;height:100%;object-fit:cover;display:block}
@keyframes mq{from{transform:translateX(0)}to{transform:translateX(calc(-50% - 8px))}}
.kb-band{position:relative;height:clamp(340px,60vh,600px);display:flex;align-items:center;justify-content:center;overflow:hidden;background:#000}
.kb-img{position:absolute;inset:-6%;background-size:cover;background-position:center;animation:kb 22s ease-in-out infinite alternate}
@keyframes kb{from{transform:scale(1) translateY(0)}to{transform:scale(1.16) translateY(-2%)}}
.kb-grad{position:absolute;inset:0;background:rgba(0,0,0,.42)}
.kb-title{font-size:clamp(26px,6vw,54px);font-weight:700;color:#fff;letter-spacing:-.02em;text-align:center;padding:0 24px;margin:0;max-width:820px;line-height:1.1}
.features{padding:clamp(56px,10vw,96px) clamp(16px,5vw,40px);max-width:1120px;margin:0 auto}
.feat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:clamp(12px,2vw,20px)}
.feat-card{background:#F5F5F7;border-radius:24px;padding:clamp(24px,5vw,34px);height:100%;box-sizing:border-box}
.feat-ic{width:48px;height:48px;border-radius:14px;background:#fff;display:flex;align-items:center;justify-content:center;margin-bottom:18px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.feat-t{font-size:21px;font-weight:700;letter-spacing:-.01em;margin:0 0 6px}
.feat-d{font-size:15.5px;color:#6E6E73;line-height:1.5;margin:0}
.showcase{padding:clamp(40px,8vw,90px) clamp(12px,4vw,40px);max-width:1200px;margin:0 auto}
.showcase-box{position:relative;height:clamp(340px,70vh,720px);overflow:hidden;background:#000}
.showcase-grad{position:absolute;inset:0;background:linear-gradient(180deg,transparent 50%,rgba(0,0,0,.55) 100%)}
.showcase-t{font-size:clamp(24px,6vw,52px);font-weight:700;color:#fff;letter-spacing:-.02em;line-height:1.05;margin:0}
.cta{padding:clamp(80px,15vw,160px) 24px;text-align:center;background:#1D1D1F;color:#fff}
.cta-h{font-size:clamp(32px,8vw,64px);font-weight:700;letter-spacing:-.02em;line-height:1.05;margin:0}
.cta-p{font-size:clamp(16px,4vw,20px);color:rgba(255,255,255,.7);margin:18px auto 32px;max-width:500px}
.btn-white{display:inline-flex;align-items:center;gap:8px;font-size:18px;font-weight:600;color:#1D1D1F;background:#fff;padding:16px 36px;border-radius:980px;text-decoration:none}
.footer{padding:44px 24px;text-align:center;background:#000;color:rgba(255,255,255,.5);font-size:13px}
.foot-a{color:rgba(255,255,255,.7);text-decoration:none}
.lb{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.93);display:flex;align-items:center;justify-content:center;padding:16px}
.lb-x{position:absolute;top:16px;right:16px;width:44px;height:44px;border-radius:999px;border:none;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2}
.lb-img{max-width:96vw;max-height:90vh;border-radius:16px;object-fit:contain}
@media (prefers-reduced-motion:reduce){.mq-track,.kb-img{animation:none}}
`;

import React, { useEffect, useRef, useState } from "react";
import { Link } from "wouter";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const TOTAL_FRAMES = 61;
const framePath = (n: number) => `${BASE}/frames/ezgif-frame-${String(n).padStart(3, "0")}.jpg`;
const videoCommercial = `${BASE}/sneaker-commercial.mp4`;
const videoAmbient = `${BASE}/brand-ambient.mp4`;

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [isNavScrolled, setIsNavScrolled] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(1);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const sequenceSectionRef = useRef<HTMLElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  
  // Custom cursor
  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;
    let mouseX = 0;
    let mouseY = 0;
    let cursorX = 0;
    let cursorY = 0;
    let isHovering = false;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      
      const target = e.target as HTMLElement;
      isHovering = target.tagName.toLowerCase() === 'a' || 
                   target.tagName.toLowerCase() === 'button' ||
                   window.getComputedStyle(target).cursor === 'pointer';
    };

    window.addEventListener("mousemove", onMouseMove);
    
    const animate = () => {
      cursorX += (mouseX - cursorX) * 0.15;
      cursorY += (mouseY - cursorY) * 0.15;
      
      cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%) scale(${isHovering ? 2.3 : 1})`;
      cursor.style.borderWidth = isHovering ? '1px' : '0px';
      cursor.style.backgroundColor = isHovering ? 'transparent' : '#C0392B';
      cursor.style.borderColor = isHovering ? '#C0392B' : 'transparent';
      
      requestAnimationFrame(animate);
    };
    animate();
    
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  // Preloader
  useEffect(() => {
    let loadedCount = 0;
    const images: HTMLImageElement[] = [];

    const loadImages = async () => {
      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        img.src = framePath(i);
        img.onload = () => {
          loadedCount++;
          setLoadProgress((loadedCount / TOTAL_FRAMES) * 100);
          if (loadedCount === TOTAL_FRAMES) {
            setTimeout(() => setIsLoaded(true), 500);
          }
        };
        images.push(img);
      }
      imagesRef.current = images;
    };
    
    loadImages();
  }, []);

  // Navbar scroll
  useEffect(() => {
    const handleScroll = () => {
      setIsNavScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Particle Canvas
  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const particles = Array.from({ length: 60 }).map(() => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 1 + 1,
      speedY: Math.random() * 0.5 + 0.2,
      opacity: Math.random() * 0.2 + 0.1
    }));
    
    let animationId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(192, 57, 43, ${p.opacity})`;
        ctx.fill();
        
        p.y -= p.speedY;
        if (p.y < 0) {
          p.y = canvas.height;
          p.x = Math.random() * canvas.width;
        }
      });
      animationId = requestAnimationFrame(render);
    };
    render();
    
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Canvas Sequence Scroll
  useEffect(() => {
    const handleScroll = () => {
      if (!sequenceSectionRef.current || !canvasRef.current) return;
      const section = sequenceSectionRef.current;
      const rect = section.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      const distance = window.scrollY - section.offsetTop;
      const totalDistance = section.clientHeight - viewportHeight;
      let progress = distance / totalDistance;
      progress = Math.max(0, Math.min(1, progress));
      setScrollProgress(progress);
      
      const frameIndex = Math.min(TOTAL_FRAMES - 1, Math.floor(progress * TOTAL_FRAMES));
      setCurrentFrame(frameIndex + 1);
      
      const ctx = canvasRef.current.getContext("2d");
      if (ctx && imagesRef.current[frameIndex]) {
        const img = imagesRef.current[frameIndex];
        const canvas = canvasRef.current;
        
        // Draw image covering the canvas or fitting inside
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const hRatio = canvas.width / img.width;
        const vRatio = canvas.height / img.height;
        const ratio = Math.min(hRatio, vRatio);
        
        const centerShiftX = (canvas.width - img.width * ratio) / 2;
        const centerShiftY = (canvas.height - img.height * ratio) / 2;
        
        ctx.drawImage(img, 0, 0, img.width, img.height, 
                      centerShiftX, centerShiftY, img.width * ratio, img.height * ratio);
      }
    };
    
    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Initial draw
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isLoaded]);

  // Video autoplay observing
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && videoRef.current) {
            videoRef.current.play().catch(() => {});
          } else if (videoRef.current) {
            videoRef.current.pause();
          }
        });
      },
      { threshold: 0.5 }
    );
    
    if (videoRef.current) {
      observer.observe(videoRef.current);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div className="bg-[#050505] text-[#F5F5F5] min-h-screen font-inter selection:bg-[#C0392B] selection:text-white">
      {/* Custom Cursor */}
      <div 
        ref={cursorRef} 
        className="fixed top-0 left-0 w-[12px] h-[12px] rounded-full pointer-events-none z-[999999] hidden md:block transition-colors duration-200" 
      />

      {/* SECTION 0 — LOADING SCREEN */}
      <div 
        className={`fixed inset-0 z-[99999] bg-[#050505] flex flex-col items-center justify-center transition-opacity duration-500 pointer-events-none ${isLoaded ? 'opacity-0' : 'opacity-100'}`}
      >
        <h1 className="font-bebas text-[32px] tracking-[8px] text-[#F5F5F5] mb-8">ARCH FIT</h1>
        <div className="w-[200px] h-[1px] bg-[#1A1A1A] relative overflow-hidden">
          <div 
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-[#C0392B] to-[#E74C3C] transition-all duration-300"
            style={{ width: `${loadProgress}%` }}
          />
        </div>
        <p className="font-inter text-[11px] text-[#555555] tracking-[2px] mt-4 uppercase">Loading...</p>
      </div>

      {/* SECTION 1 — NAVBAR */}
      <nav className={`fixed top-0 left-0 right-0 z-[9999] transition-all duration-300 px-5 md:px-8 py-4 flex items-center justify-between ${isNavScrolled ? 'bg-[rgba(5,5,5,0.85)] backdrop-blur-[20px] saturate-150 border-b border-[#1A1A1A]' : 'bg-transparent border-b border-transparent'}`}>
        <div className="flex items-center">
          <h2 className="font-bebas text-[22px] tracking-[4px]">ARCH FIT</h2>
          <span className="text-[#C0392B] text-[8px] ml-1 mb-2">●</span>
        </div>
        
        <div className="hidden md:flex items-center gap-[40px]">
          {['Design', 'Technology', 'Comfort', 'Get Yours'].map(item => (
            <a key={item} href="#" className="font-inter font-medium text-[13px] text-[#A0A0A0] hover:text-[#F5F5F5] relative group transition-colors">
              {item}
              <span className="absolute -bottom-1 left-0 w-full h-[2px] bg-[#C0392B] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"></span>
            </a>
          ))}
        </div>
        
        <a 
          href="https://www.skechers.com/women/shoes/walking/arch-fit/" 
          target="_blank" 
          rel="noopener noreferrer"
          className="font-space font-semibold text-[12px] tracking-[2px] uppercase text-[#C0392B] border border-[#C0392B] rounded-[2px] py-2 px-5 hover:bg-[#C0392B] hover:text-[#F5F5F5] hover:shadow-[0_0_20px_rgba(192,57,43,0.4)] transition-all duration-300"
        >
          Buy Now
        </a>
      </nav>

      {/* SECTION 2 — HERO */}
      <section className="relative h-screen w-full flex items-center overflow-hidden bg-[#050505]">
        {/* Atmosphere effects */}
        <div className="absolute inset-0 z-0 opacity-60 animate-[breathe_6s_infinite_alternate] pointer-events-none" 
             style={{ background: 'radial-gradient(ellipse 60% 50% at 20% 60%, rgba(192,57,43,0.15) 0%, transparent 70%), radial-gradient(ellipse 40% 60% at 80% 40%, rgba(100,0,0,0.08) 0%, transparent 70%)' }}>
        </div>
        
        <canvas ref={particleCanvasRef} className="absolute inset-0 z-0 pointer-events-none" />

        <div className="relative z-10 pl-5 md:pl-[8%] flex flex-col justify-center h-full">
          <div className="animate-[fadeUp_1s_ease_0s_both]">
            <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[6px] block mb-4 uppercase">Skechers</span>
          </div>
          <div className="animate-[fadeUp_1s_ease_0.2s_both]">
            <h1 className="font-bebas text-[clamp(60px,12vw,160px)] leading-[0.85] text-[#F5F5F5] m-0">ARCH FIT</h1>
          </div>
          <div className="animate-[fadeUp_1s_ease_0.5s_both]">
            <p className="font-rajdhani font-light text-[clamp(14px,2vw,22px)] text-[#A0A0A0] tracking-[3px] mt-4">Where Design Meets Science</p>
          </div>
          <div className="w-[40px] h-[1px] bg-[#C0392B] mt-8 animate-[fadeUp_1s_ease_0.8s_both] origin-left" />
          
          <div className="absolute bottom-8 left-5 md:left-[8%] animate-[fadeUp_1s_ease_1.2s_both] flex flex-col gap-2">
            <span className="font-inter text-[12px] text-[#555555]">Scroll to explore</span>
            <span className="text-[#555555] animate-bounce">↓</span>
          </div>
        </div>

        <img 
          src={framePath(1)} 
          alt="Arch Fit Sneaker" 
          className="absolute right-[-10%] md:right-[5%] top-1/2 -translate-y-1/2 w-[80vw] md:w-[50vw] max-w-[800px] object-contain animate-[fadeUp_1s_ease_0.3s_both] z-10"
        />
      </section>

      {/* SECTION 3 — SCROLL SEQUENCE */}
      <section id="scroll-sequence" ref={sequenceSectionRef} className="relative h-[500vh]">
        <div className="sequence-pin-container sticky top-0 h-screen bg-[#050505] overflow-hidden flex items-center justify-center">
          <canvas 
            ref={canvasRef} 
            width={1000} 
            height={600} 
            className="w-[90vw] md:w-[70vw] max-w-[900px]"
          />
          
          {/* Scroll progress bar */}
          <div className="absolute right-5 md:right-8 top-1/2 -translate-y-1/2 w-[2px] h-[120px] bg-[#1A1A1A] rounded-full overflow-hidden">
            <div 
              className="w-full bg-gradient-to-b from-[#C0392B] to-[#E74C3C]" 
              style={{ height: `${scrollProgress * 100}%` }}
            />
          </div>
          
          {/* Frame counter */}
          <div className="absolute bottom-8 right-5 md:right-8 font-rajdhani text-[11px] text-[#333333] tracking-[2px]">
            {String(currentFrame).padStart(2, '0')} / {TOTAL_FRAMES}
          </div>

          {/* Text Panels */}
          <div className="absolute left-5 md:left-[8%] top-1/2 -translate-y-1/2 w-full max-w-[400px] pointer-events-none">
            {/* Panel 1 */}
            <div className={`absolute top-0 left-0 transition-opacity duration-500 -translate-y-1/2 ${scrollProgress >= 0 && scrollProgress < 0.24 ? 'opacity-100' : 'opacity-0'}`}>
              <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[5px] uppercase block mb-4">Design</span>
              <h2 className="font-space font-bold text-[clamp(26px,3.5vw,48px)] leading-[1.1] text-[#F5F5F5] mb-4">Built for the Dark.</h2>
              <p className="font-inter font-normal text-[clamp(13px,1.3vw,16px)] leading-[1.7] text-[#A0A0A0]">Every curve engineered in shadow. Pure black. No compromises.</p>
            </div>
            
            {/* Panel 2 */}
            <div className={`absolute top-0 left-0 transition-opacity duration-500 -translate-y-1/2 ${scrollProgress >= 0.24 && scrollProgress < 0.48 ? 'opacity-100' : 'opacity-0'}`}>
              <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[5px] uppercase block mb-4">Upper</span>
              <h2 className="font-space font-bold text-[clamp(26px,3.5vw,48px)] leading-[1.1] text-[#F5F5F5] mb-4">Engineered Mesh.</h2>
              <p className="font-inter font-normal text-[clamp(13px,1.3vw,16px)] leading-[1.7] text-[#A0A0A0]">Lightweight knit construction breathes as you move. Flexible yet structured.</p>
            </div>
            
            {/* Panel 3 */}
            <div className={`absolute top-0 left-0 transition-opacity duration-500 -translate-y-1/2 ${scrollProgress >= 0.48 && scrollProgress < 0.73 ? 'opacity-100' : 'opacity-0'}`}>
              <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[5px] uppercase block mb-4">Technology</span>
              <h2 className="font-space font-bold text-[clamp(26px,3.5vw,48px)] leading-[1.1] text-[#F5F5F5] mb-4">Arch Fit Technology.</h2>
              <p className="font-inter font-normal text-[clamp(13px,1.3vw,16px)] leading-[1.7] text-[#A0A0A0]">Podiatrist-certified support. A removable Arch Fit insole delivers all-day comfort from the ground up.</p>
            </div>
            
            {/* Panel 4 */}
            <div className={`absolute top-0 left-0 transition-opacity duration-500 -translate-y-1/2 ${scrollProgress >= 0.73 && scrollProgress <= 1.0 ? 'opacity-100' : 'opacity-0'}`}>
              <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[5px] uppercase block mb-4">Sole</span>
              <h2 className="font-space font-bold text-[clamp(26px,3.5vw,48px)] leading-[1.1] text-[#F5F5F5] mb-4">Four Layers. One Purpose.</h2>
              <p className="font-inter font-normal text-[clamp(13px,1.3vw,16px)] leading-[1.7] text-[#A0A0A0]">Shoe upper. Memory foam insole. Arch Fit midsole. Rubber outsole. Each layer doing its job perfectly.</p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4 — FEATURE HIGHLIGHTS */}
      <section className="bg-[#1A1A1A] py-[1px]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-[1px]">
          {/* Card 1 */}
          <div className="bg-[#0A0A0A] p-[40px] md:p-[48px_40px] transition-all duration-400 hover:bg-[#111111] hover:shadow-[0_0_40px_rgba(192,57,43,0.08)] group">
            <span className="font-rajdhani font-medium text-[10px] text-[#C0392B] tracking-[5px] uppercase block mb-8">Comfort</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-6">
              <path d="M12 22C12 22 17 18.5 17 13C17 7.5 14.5 2 12 2C9.5 2 7 7.5 7 13C7 18.5 12 22 12 22Z" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M9 13C9 13 10.5 14 12 14C13.5 14 15 13 15 13" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h3 className="font-space font-bold text-[clamp(20px,2.5vw,30px)] text-[#F5F5F5] mb-4">All-Day Arch Support</h3>
            <p className="font-inter text-[14px] text-[#A0A0A0] leading-relaxed mb-10">Podiatrist-certified Arch Fit insole cradles your foot for hours of fatigue-free wear.</p>
            <div className="flex items-baseline gap-2 mt-auto">
              <span className="font-bebas text-[52px] text-[#F5F5F5] leading-none">61%</span>
              <span className="font-inter font-light text-[12px] text-[#555555]">more energy return</span>
            </div>
          </div>
          
          {/* Card 2 */}
          <div className="bg-[#0A0A0A] p-[40px] md:p-[48px_40px] transition-all duration-400 hover:bg-[#111111] hover:shadow-[0_0_40px_rgba(192,57,43,0.08)] group">
            <span className="font-rajdhani font-medium text-[10px] text-[#C0392B] tracking-[5px] uppercase block mb-8">Upper</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-6">
              <path d="M3 3H21V21H3V3Z" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 10H21" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M3 17H21" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M10 3V21" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M17 3V21" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h3 className="font-space font-bold text-[clamp(20px,2.5vw,30px)] text-[#F5F5F5] mb-4">Engineered Knit</h3>
            <p className="font-inter text-[14px] text-[#A0A0A0] leading-relaxed mb-10">Premium machine-washable mesh upper wraps your foot in breathable, flexible comfort.</p>
            <div className="flex items-baseline gap-2 mt-auto">
              <span className="font-bebas text-[52px] text-[#F5F5F5] leading-none">200g</span>
              <span className="font-inter font-light text-[12px] text-[#555555]">ultra-lightweight</span>
            </div>
          </div>
          
          {/* Card 3 */}
          <div className="bg-[#0A0A0A] p-[40px] md:p-[48px_40px] transition-all duration-400 hover:bg-[#111111] hover:shadow-[0_0_40px_rgba(192,57,43,0.08)] group">
            <span className="font-rajdhani font-medium text-[10px] text-[#C0392B] tracking-[5px] uppercase block mb-8">Sole</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mb-6">
              <path d="M4 6H20" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M4 10H20" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M4 14H20" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M4 18H20" stroke="#C0392B" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <h3 className="font-space font-bold text-[clamp(20px,2.5vw,30px)] text-[#F5F5F5] mb-4">4-Layer Construction</h3>
            <p className="font-inter text-[14px] text-[#A0A0A0] leading-relaxed mb-10">Each layer of the Arch Fit midsole works in harmony for cushioning, rebound, and durability.</p>
            <div className="flex items-baseline gap-2 mt-auto">
              <span className="font-bebas text-[52px] text-[#F5F5F5] leading-none">4</span>
              <span className="font-inter font-light text-[12px] text-[#555555]">distinct layers</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 — TECH BREAKDOWN */}
      <section className="py-[120px] px-5 bg-[#050505] relative flex flex-col items-center">
        <div className="absolute inset-0 z-0 pointer-events-none opacity-50" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.01) 2px, rgba(255,255,255,0.01) 4px)' }} />
        
        <div className="relative z-10 w-full max-w-6xl mx-auto flex flex-col items-center">
          <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[6px] uppercase block mb-6 text-center">Technology</span>
          <h2 className="font-space font-bold text-[clamp(32px,5vw,60px)] text-[#F5F5F5] text-center mb-6">The Science of Every Step</h2>
          <p className="font-inter font-normal text-[16px] text-[#A0A0A0] text-center max-w-[500px] mb-20">Skechers Arch Fit isn't just comfortable. It's clinically proven.</p>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 md:gap-8 w-full">
            {[
              { num: "20", suffix: "+ yrs", label: "Years of Research" },
              { num: "100", suffix: "+ M", label: "Happy Wearers" },
              { num: "5", suffix: " ★", label: "Comfort Rating" },
              { num: "1", suffix: " day", label: "To Feel the Difference" }
            ].map((stat, i) => (
              <div key={i} className="flex flex-col border-l-[3px] border-[#C0392B] pl-6">
                <div className="flex items-baseline gap-1">
                  <span className="font-bebas text-[clamp(48px,7vw,96px)] leading-[0.9] text-[#F5F5F5]">{stat.num}</span>
                  <span className="font-bebas text-[clamp(24px,3vw,36px)] text-[#C0392B]">{stat.suffix}</span>
                </div>
                <span className="font-inter font-light text-[14px] text-[#A0A0A0] mt-2 uppercase tracking-wide">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6 — VIDEO SHOWCASE */}
      <section className="relative h-screen w-full bg-black overflow-hidden flex flex-col items-center justify-center">
        <video 
          ref={videoRef}
          src={videoCommercial} 
          muted 
          playsInline 
          loop
          preload="metadata"
          className="absolute inset-0 w-full h-full object-cover opacity-70"
        />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(5,5,5,0.6) 0%, rgba(5,5,5,0.1) 40%, rgba(5,5,5,0.1) 60%, rgba(5,5,5,0.8) 100%)' }} />
        
        <div className="relative z-10 flex flex-col items-center text-center px-5 max-w-3xl">
          <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[6px] uppercase block mb-6">In Motion</span>
          <h2 className="font-space font-bold text-[clamp(36px,5vw,72px)] text-[#F5F5F5] mb-6">Move Like Never Before.</h2>
          <p className="font-inter font-normal text-[16px] text-[#A0A0A0] mb-12">The Skechers Arch Fit in action. Engineered for performance. Built for life.</p>
          
          <button 
            onClick={() => {
              if (videoRef.current) {
                if (videoRef.current.paused) videoRef.current.play();
                else videoRef.current.pause();
              }
            }}
            className="w-[72px] h-[72px] rounded-full border-[1.5px] border-[rgba(255,255,255,0.3)] bg-[rgba(0,0,0,0.4)] backdrop-blur-[10px] flex items-center justify-center hover:border-[#C0392B] hover:shadow-[0_0_30px_rgba(192,57,43,0.3)] transition-all duration-300 group"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="ml-1 group-hover:fill-[#C0392B] transition-colors">
              <path d="M6 4L20 12L6 20V4Z" fill="white" className="group-hover:fill-[#C0392B]" />
            </svg>
          </button>
        </div>
      </section>

      {/* SECTION 7 — AMBIENT VIDEO SPLIT */}
      <section className="py-[80px] md:py-[120px] px-5 md:px-[8%] bg-[#050505]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-12 md:gap-20 items-center">
          <div className="w-full md:w-[60%]">
            <video 
              src={videoAmbient}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-[400px] md:h-[520px] object-cover rounded-[4px] border border-[#1A1A1A]"
            />
          </div>
          
          <div className="w-full md:w-[40%] flex flex-col">
            <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[5px] uppercase block mb-6">The Experience</span>
            <h2 className="font-space font-bold text-[clamp(28px,3.5vw,48px)] leading-[1.1] text-[#F5F5F5] mb-8">Step Into Something Different.</h2>
            
            <p className="font-inter font-normal text-[15px] leading-[1.8] text-[#A0A0A0] mb-6">
              The Arch Fit isn't designed for gym selfies. It's for the person who walks miles, stands all day, and demands something in return.
            </p>
            <p className="font-inter font-light italic text-[14px] text-[#666666]">
              A shoe that gives back what the day takes out.
            </p>
            
            <hr className="border-t border-[#1A1A1A] my-8" />
            
            <div>
              <div className="font-bebas text-[64px] leading-none text-[#F5F5F5] mb-2">200,000+</div>
              <div className="font-inter font-light text-[12px] text-[#A0A0A0] uppercase tracking-wide">5-star reviews globally</div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8 — CTA + FOOTER */}
      <section className="relative min-h-[60vh] flex flex-col justify-between bg-[#050505]">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 80%, rgba(192,57,43,0.12) 0%, transparent 70%)' }} />
        
        <div className="flex-1 flex flex-col items-center justify-center text-center px-5 relative z-10 py-20">
          <span className="font-rajdhani font-medium text-[11px] text-[#C0392B] tracking-[6px] uppercase block mb-6">Ready to Move?</span>
          <h2 className="font-bebas text-[clamp(48px,7vw,96px)] text-[#F5F5F5] leading-none mb-6">Your Next Step Starts Here.</h2>
          <p className="font-inter font-light text-[16px] text-[#A0A0A0] mb-12">Skechers Arch Fit. Feel it from the first step.</p>
          
          <a 
            href="https://www.skechers.com/women/shoes/walking/arch-fit/"
            target="_blank"
            rel="noopener noreferrer"
            className="relative overflow-hidden inline-flex items-center justify-center font-space font-semibold text-[14px] text-[#F5F5F5] tracking-[3px] uppercase bg-[#C0392B] py-[18px] px-[52px] rounded-[2px] transition-transform duration-300 hover:-translate-y-[2px] hover:shadow-[0_8px_40px_rgba(192,57,43,0.5)] group"
          >
            <span className="relative z-10 flex items-center gap-2">Get Yours <span>→</span></span>
            <div className="absolute inset-0 bg-white/20 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] skew-x-[-20deg]" />
          </a>
        </div>

        <footer className="w-full border-t border-[#0F0F0F] bg-[#050505] py-10 px-5 md:px-[5vw] relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-4">
            <span className="font-bebas text-[18px] tracking-wider text-[#F5F5F5]">ARCH FIT</span>
            <span className="font-inter font-light text-[12px] text-[#333333]">© 2025 Skechers. All rights reserved.</span>
          </div>
          <div className="font-inter font-normal text-[12px] text-[#333333] flex gap-4">
            <a href="#" className="hover:text-[#A0A0A0] transition-colors">Privacy Policy</a>
            <span>·</span>
            <a href="#" className="hover:text-[#A0A0A0] transition-colors">Terms of Use</a>
          </div>
        </footer>
      </section>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}} />
    </div>
  );
}

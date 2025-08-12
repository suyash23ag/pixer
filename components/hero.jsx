"use client";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import React, { useState, useEffect } from 'react';

export const HeroSection = () => {
  const [textvisible, setTextvisible] = useState(false);
  const [demoHovered, setDemoHovered] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTextvisible(true), 500);
    return () => clearTimeout(timer);
  }, []);

  return(
    <section className="min-h-screen flex items-center justify-center relative overflow-hidden">
    <div className="text-center z-10 px-60">
        <div
        className={`transition-all duration-1000 ${textvisible ? "obacity-100 translate-y-0":"opacity-0 translate-y-10"}`} 
        >
            <h1 className="text-6xl md:text-9xl font-black mb-6 tracking-tight">
                <br/>
                <span
  className="bg-gradient-to-r from-[#00f2fe] via-[#7a08fa] to-[#00f2fe] 
             bg-clip-text text-transparent 
             animate-pulse 
             font-extrabold 
             tracking-widest 
             text-5xl 
             drop-shadow-[0_1px_8px_rgba(122,8,250,0.5)] 
             transition-transform duration-300 
             hover:scale-105"
>
  Create<span className="mx-1">🚀</span>Without<span className="mx-1">🌌</span>Limits
</span>

            </h1>

            <p className='text-xl text-gray-400- mb-8 max-w-3xl mx-auto leading-realaxed'>
                Proffesional image editing powered by Ai , Crop, resize, adjust,colors, remove backgrounds, and enhance your images with cutting-edge technology.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">

            <Link href="/dashboard">
              <Button variant="primary" size="xl">
                Start Creating
              </Button>
            </Link>
            <Button variant="glass" size="xl">
              Watch Demo
            </Button>
          </div>
        </div>

 {/* 3D Demo Interface */}
<div
  className={`relative max-w-4xl mx-auto transition-all duration-1000 ${
    textvisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-20"
  } ${demoHovered ? "transform scale-105 rotate-[1deg]" : ""}`}
  onMouseEnter={() => setDemoHovered(true)}
  onMouseLeave={() => setDemoHovered(false)}
  style={{ perspective: "1200px" }}
>
  <div className="backdrop-blur-xl bg-gradient-to-tr from-[#0f0c29] via-[#302b63] to-[#24243e] border border-purple-500/20 rounded-3xl p-6 shadow-2xl shadow-purple-800/30 transform-gpu">
    <div className="bg-gradient-to-r from-[#141e30] to-[#243b55] rounded-2xl p-8 min-h-96">
      <div className="flex items-center justify-between mb-6">
        <div className="flex space-x-2">
          <div className="w-3 h-3 bg-red-500 rounded-full animate-ping"></div>
          <div className="w-3 h-3 bg-yellow-400 rounded-full animate-ping delay-100"></div>
          <div className="w-3 h-3 bg-green-400 rounded-full animate-ping delay-200"></div>
        </div>
        <div className="text-pink-400 text-sm font-mono tracking-wide">Pixer Pro 🚀</div>
      </div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { icon: "✂️", label: "Crop" },
          { icon: "📐", label: "Resize" },
          { icon: "🎨", label: "Adjust" },
          { icon: "🤖", label: "AI Tools" },
        ].map((tool, index) => (
          <div
            key={index}
            className="backdrop-blur-md bg-white/5 rounded-xl p-4 text-center hover:bg-white/10 hover:scale-105 hover:shadow-lg transition-all duration-300 cursor-pointer border border-white/10"
            title={tool.label}
          >
            <div className="text-3xl mb-1">{tool.icon}</div>
            <div className="text-xs text-purple-200 font-semibold tracking-wider">{tool.label}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center">
        <div className="w-full h-48 bg-gradient-to-r from-[#00F260] via-[#0575E6] to-[#00F260] rounded-2xl shadow-xl flex items-center justify-center border border-white/20">
          <div className="text-white font-bold text-xl tracking-wide animate-pulse">
            Your  Canvas ⚡
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

    </div>
  </section>
  );
};

export default HeroSection;

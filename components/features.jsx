"use client";
import UseInterfaceObserver from "@/hooks/use-intersection-observer";

import React,{useState} from 'react'

const FeatureCard = ({ icon, title, description, delay = 0 }) => {
    const [ref, isVisible] = UseInterfaceObserver();
    const [isHovered, setIsHovered] = useState(false);
  
    return (
      <div
        ref={ref}
        className={`backdrop-blur-xl bg-gradient-to-br from-white/10 via-white/5 to-white/10 border border-white/20 rounded-3xl p-8 transition-all duration-700 ease-in-out cursor-pointer shadow-lg hover:shadow-2xl ${
          isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        } ${isHovered ? "scale-[1.06] rotate-[1.5deg] shadow-white/20" : ""}`}
        style={{
          transitionDelay: `${delay}ms`,
          boxShadow: isHovered ? "0 10px 30px rgba(255,255,255,0.15)" : "none",
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="text-4xl mb-4">{icon}</div>
        <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
        <p className="text-gray-300 leading-relaxed">{description}</p>
      </div>
    );
  };
  

 

const FeaturesSection = () => {
    const features = [
        {
          icon: "✂️",
          title: "Smart Crop & Magic Resize",
          description:
            "Snip like a pro! Auto-detect faces, keep focus, and resize intelligently — all while keeping crisp quality across any dimension.",
        },
        {
          icon: "🎨",
          title: "Pro Color & Light Tuning",
          description:
            "Master your mood. Tweak brightness, contrast, and tones with cinematic precision — or let auto-enhance do the magic for you.",
        },
        {
          icon: "🤖",
          title: "AI-Powered Background Eraser",
          description:
            "Zap away backgrounds in one click! Advanced AI hugs edges, handles flyaway hair, and nails fine details effortlessly.",
        },
        {
          icon: "🧠✨",
          title: "Intelligent Content Editor",
          description:
            "Say it, see it. Use natural prompts to erase, replace, or reimagine any part of your image with generative AI magic.",
        },
        {
          icon: "🖼️➕",
          title: "Infinite Canvas Extender",
          description:
            "Out of frame? No problem. Expand borders seamlessly using generative fill that blends like it was always meant to be there.",
        },
        {
          icon: "🚀",
          title: "4× AI Image Upscaler",
          description:
            "Zoom in without losing sharpness! Upscale your images up to 4× using smart AI that enhances detail and reduces blur.",
        },
      ];
      


  return( 
  <section className='py-20' id="features">
<div className="max-w-7xl mx-auto px-6">
    <div className="text-center mb-16">
      <h2 className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent mb-6">
        Powerful AI feature
        </h2> 
        <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Everything you need to create, edit, and enhance images with
            professional-grade tools powered by cutting-edge AI technology.
          </p>
    </div>
    <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-8'>
{features.map((feature,index)=>{
return <FeatureCard key={index} {...feature} delay={index * 100}/>;

})}
  
    </div>
 
</div>
  </section>
  );
  
};



export default FeaturesSection;

import HeroSection from "@/components/hero";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import FeaturesSection from "@/components/features";
import Pricing from"@/components/pricing";
export default function Home() {
const stats=[
  {label:"Images Proessed", value:1000, suffix:"+"},
  {label:"Active Users", value:50, suffix:"+"},
  {label:"Ai Transformations", value:5000, suffix:"+"},
  {label:"User Satisfaction", value:98, suffix:"%"},
];
  return (
 <div>

  {/*hero*/}
  <HeroSection/>
{/*hero*/}
<section className="py-20">
  <div className="max-w-6xl mx-auto px-6">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8"> 
      {stats.map((stat, index) => {
        return ( 
          <div key={index} className="text-center">
            <div className="text-4xl lg:text-5xl font-bold mb-2 bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              <div>{stat.value.toLocaleString()}
                {stat.suffix}</div> 
              <div className="text-gray-400 uppercase tracking-wider text-sm"> 
                {stat.label}
              </div>
            </div>
          </div> 
        ); // 
      })} 
    </div>
  </div>
</section>

  {/* features*/}
  <FeaturesSection/>

  {/*hero*/}
 <Pricing />
  <section className="py-20 text-center">
    <div className="max-w-4xl mx-auto px-6">
      <h2 className="text-5xl font-bold mb-6">
     Lets   <span className="bg-gradient-to-r from-blue-400 via-purple-500 to-cyan-400 bg-clip-text text-transparent animate-pulse">  Create Something Amzaing?</span>
      </h2>
      <p className="text-xl text-gray-400 mb-8 max-w-3xl mx-auto leading-relaxed">
            Professional image editing powered by AI. Crop, resize, adjust
            colors, remove backgrounds, and enhance your images with
            cutting-edge technology.
          </p>
          <Link href="/dashboard">
              <Button variant="primary" size="xl">
               😎 lets Go
              </Button>
            </Link>
    </div>
  </section>
  </div>

  );
}

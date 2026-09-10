import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Printer,  
  ShieldCheck, 
  Boxes, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Factory, 
  Award, 
  Cpu
} from 'lucide-react';

export default function AboutPage() {
  useEffect(() => {
    document.title = 'About Us | PixelToPieces Commercial Press';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'In-house commercial Heidelberg offset press in Bangalore. Wholesale volume tiers, 350+ GSM heavy cardstocks, and automated print file proofing.');
  }, []);

  return (
    <div className="py-12 bg-gray-50 min-h-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-8">
          <Link to="/" className="hover:text-gray-900 transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="font-semibold text-gray-800">About Us</span>
        </div>

        {/* Hero Banner */}
        <div className="bg-[#173424] text-white rounded-3xl p-8 sm:p-12 lg:p-16 mb-12 shadow-md relative overflow-hidden">
          <div className="max-w-3xl relative z-10">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-500/30 px-3 py-1.5 rounded-full uppercase tracking-wider mb-6">
              <Factory className="w-3.5 h-3.5" />
              <span>Bangalore Production Facility</span>
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-6">
              Precision Commercial Printing,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
                Direct From the Pressroom.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-emerald-100/90 leading-relaxed max-w-2xl font-normal mb-8">
              PixelToPieces operates an in-house commercial press facility engineered for brands, creative design studios, and corporate enterprises demanding uncompromising fidelity, heavy 350+ GSM stocks, and true wholesale volume pricing.
            </p>

            <div className="flex flex-wrap gap-4">
              <Link
                to="/visiting-cards"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-[#0f2318] font-bold px-6 py-3 rounded-xl text-xs transition-colors shadow-xs"
              >
                <span>Explore Commercial Products</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-5 py-3 rounded-xl text-xs transition-colors border border-white/15"
              >
                <span>Contact Production Team</span>
              </Link>
            </div>
          </div>

          <div className="absolute right-[-2%] top-1/2 -translate-y-1/2 opacity-10 pointer-events-none hidden lg:block">
            <Printer className="w-[450px] h-[450px] text-emerald-400" />
          </div>
        </div>

        {/* Brand Story & Philosophy */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-600" />
              <span>Our Pressroom Philosophy</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Eliminating the Middleman in Commercial Print
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Most online print platforms are digital brokers who outsource orders to disparate third-party job printers with unpredictable calibration and variance in cardstock weights. 
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              At PixelToPieces, every print run is manufactured inside our Bangalore facility. Operating our own commercial offset and high-speed digital equipment gives us direct end-to-end control over sheet tension, ink density, hydraulic die-cutting tolerances, and specialty finishes.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span className="text-xs text-gray-700 font-medium">
                  <strong>Zero Outsourcing:</strong> Real Heidelberg offset presses and programmable hydraulic guillotines on site.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span className="text-xs text-gray-700 font-medium">
                  <strong>Strict Pre-Flight Standards:</strong> Automated 300 DPI pre-flight and 3mm bleed margin verification.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span className="text-xs text-gray-700 font-medium">
                  <strong>Sliding Volume Tiers:</strong> Real wholesale discounts starting at 1,000 units with instant online calculation.
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-3xl border border-gray-200 p-8 shadow-xs">
            <h3 className="text-base font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-emerald-700" />
              <span>Commercial Press Technical Standards</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <span className="text-gray-400 block text-[10px] uppercase font-bold mb-1">Sheet Substrates</span>
                <span className="font-bold text-gray-900 block">350 &bull; 400 GSM Artboards</span>
                <span className="text-gray-500 text-[11px]">Kraft, Pearl Metallic, & Velvet Lam</span>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <span className="text-gray-400 block text-[10px] uppercase font-bold mb-1">Color Calibration</span>
                <span className="font-bold text-gray-900 block">ISO 12647-2 Standard</span>
                <span className="text-gray-500 text-[11px]">Strict 4-Color CMYK + Pantone</span>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <span className="text-gray-400 block text-[10px] uppercase font-bold mb-1">Die-Cutting Tolerance</span>
                <span className="font-bold text-gray-900 block">&plusmn;0.5 mm Cutting Accuracy</span>
                <span className="text-gray-500 text-[11px]">Optical registration alignment</span>
              </div>

              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <span className="text-gray-400 block text-[10px] uppercase font-bold mb-1">Minimum Batch Run</span>
                <span className="font-bold text-gray-900 block">1,000 Units Wholesale</span>
                <span className="text-gray-500 text-[11px]">From &#8377;1.30 per card base</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4 Core Pillars */}
        <div className="mb-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Core Production Capabilities</h2>
            <p className="text-xs text-gray-500 mt-2">Every order runs through our disciplined three-phase commercial press workflow.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                  <Boxes className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-gray-900 mb-2">High-Volume Wholesale Tiers</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Engineered for commercial efficiency. By enforcing a 1,000-unit minimum batch size in increments of 1,000, we optimize imposition plate layout and pass pure wholesale savings directly to you.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 mt-4 block">Starting from &#8377;1,300 per 1,000 cards</span>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-gray-900 mb-2">3mm Bleed & Safe-Zone Pre-Flight</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Our system verifies that your artwork complies with industrial 3mm bleed limits and 3mm inner safe zones. This ensures sharp edge-to-edge ink coverage without clipping typography or icons.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 mt-4 block">300+ DPI Pre-Flight Verification</span>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-gray-900 mb-2">Die-Cut Geometries & Finishes</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  In addition to standard 90&deg; straight cuts, we manufacture 6mm smooth rounded corner cards and 65x65mm contemporary square formats with options for Spot UV, Raised Foil, and Velvet Matte lamination.
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 mt-4 block">Precision Custom Die-Lines</span>
            </div>
          </div>
        </div>

        {/* Bottom Banner */}
        <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center max-w-2xl mx-auto shadow-xs">
          <h3 className="text-lg font-bold text-gray-900 mb-2">Ready to Launch Your Production Run?</h3>
          <p className="text-xs text-gray-500 mb-6">
            Configure visiting card shapes, review real-time sliding volume pricing, and upload artwork directly to our press queue.
          </p>
          <Link
            to="/visiting-cards"
            className="inline-flex items-center gap-2 bg-[#173424] hover:bg-[#122b1d] text-white text-xs font-bold py-3 px-6 rounded-xl transition-colors shadow-xs"
          >
            <span>Browse Visiting Cards Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

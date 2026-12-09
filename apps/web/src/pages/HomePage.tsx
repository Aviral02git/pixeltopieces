import { Link } from 'react-router-dom';
import {
  Layers,
  ArrowRight,
  Sparkles,
  UploadCloud,
  ShieldCheck,
  Printer,
  Boxes,
  Square,
  BadgePercent,
  FileText,
  Mail
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { customer } = useAuth();

  const productCatalog = [
    {
      sku: 'VISITING_CARD',
      name: 'Premium Visiting Cards',
      category: 'Business Stationery',
      dimensions: '85 × 55 mm (+ 3mm bleed)',
      paperStock: '350 GSM Artboard / Matte / Velvet',
      basePrice: '₹1.30 / card',
      minBatch: '1,000 cards',
      link: '/visiting-cards/visiting-cards',
      icon: Layers,
      badge: 'Bestseller',
      accentColor: 'from-emerald-950 to-slate-900',
      description: 'Industrial offset printing on heavy 350 GSM stock with optional spot UV, gold foil, or velvet soft-touch laminate.'
    },
    {
      sku: 'LETTERHEAD_A4',
      name: 'Corporate Letterheads (A4)',
      category: 'Office Stationery',
      dimensions: '210 × 297 mm (ISO A4)',
      paperStock: '100 / 120 GSM Executive Bond',
      basePrice: '₹3.60 / sheet',
      minBatch: '500 sheets',
      link: '/stationery/letterheads',
      icon: FileText,
      badge: 'Corporate Standard',
      accentColor: 'from-blue-950 to-slate-900',
      description: 'Laser-safe bond paper engineered for jam-free high-speed desktop feeding, digital letterheads, and executive correspondence.'
    },
    {
      sku: 'FLYER_A5',
      name: 'Marketing Flyers (A5)',
      category: 'Direct Marketing',
      dimensions: '148 × 210 mm (Half A4)',
      paperStock: '130 / 170 GSM Gloss Art Paper',
      basePrice: '₹2.40 / flyer',
      minBatch: '500 units',
      link: '/marketing/flyers',
      icon: Printer,
      badge: 'Promotional Reach',
      accentColor: 'from-amber-950 to-slate-900',
      description: 'Vibrant CMYK full-bleed offset flyers calibrated for product launches, retail distribution, and mass marketing campaigns.'
    },
    {
      sku: 'ENVELOPE_DL',
      name: 'Executive Envelopes (DL)',
      category: 'Direct Mail',
      dimensions: '110 × 220 mm (DL Wallet)',
      paperStock: '100 GSM Premium Maplitho',
      basePrice: '₹4.00 / envelope',
      minBatch: '500 units',
      link: '/envelopes/dl',
      icon: Mail,
      badge: 'Peel & Seal',
      accentColor: 'from-purple-950 to-slate-900',
      description: 'Precision folded envelopes with heavy adhesive peel & seal flaps and optional moisture barrier window cutouts.'
    }
  ];

  return (
    <div className="flex flex-col min-h-full">
      {/* 1. HERO SECTION */}
      <section className="bg-gradient-to-b from-[#0f2318] via-[#173424] to-[#12281c] text-white relative overflow-hidden py-16 md:py-24 border-b border-emerald-900/40">
        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px]"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            {/* Press Badge */}
            <div className="inline-flex items-center gap-2 bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase mb-6 shadow-xs">
              <Printer className="w-3.5 h-3.5 text-emerald-400" />
              <span>In-House Commercial Offset Press</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight mb-6">
              Precision Commercial Printing,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
                Direct From the Press.
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-emerald-100/85 leading-relaxed mb-8 max-w-2xl font-normal">
              Wholesale volume tier pricing, industrial Heidelberg fidelity, and verified print-ready file ingestion for discerning corporate brands, creative studios, and enterprises.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-4 mb-12">
              <Link
                to="/visiting-cards"
                className="inline-flex items-center gap-2.5 bg-emerald-500 hover:bg-emerald-400 text-[#0f2318] font-bold px-6 py-3.5 rounded-xl text-sm transition-all shadow-lg shadow-emerald-950/40 hover:-translate-y-0.5"
              >
                <span>Explore Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              {customer ? (
                <Link
                  to="/account"
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white font-semibold px-5 py-3.5 rounded-xl text-sm transition-colors border border-white/15 backdrop-blur-xs"
                >
                  <span>My Account</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white font-semibold px-5 py-3.5 rounded-xl text-sm transition-colors border border-white/15 backdrop-blur-xs"
                >
                  <span>Customer Sign In</span>
                </Link>
              )}
            </div>

            {/* Capability Trust Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-emerald-800/40">
              <div className="flex items-center gap-3 text-xs text-emerald-200/90">
                <Boxes className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Multi-product wholesale volume tiers</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-emerald-200/90">
                <UploadCloud className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>300 DPI pre-flight dimension validation</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-emerald-200/90">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Strict 3mm press bleed & trim checks</span>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute right-[-5%] top-1/2 -translate-y-1/2 opacity-10 pointer-events-none hidden lg:block">
          <Layers className="w-[500px] h-[500px] text-emerald-400" />
        </div>
      </section>

      {/* 2. MULTI-PRODUCT COMMERCIAL CATALOG LINEUP */}
      <section className="py-16 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2">
                <Boxes className="w-4 h-4 text-emerald-600" />
                <span>Commercial Print Catalog</span>
              </div>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                Industrial Press Products & Dimension Matrices
              </h2>
              <p className="text-sm text-gray-600 mt-2 max-w-2xl">
                Every product is configured with calibrated bleed specifications, custom GSM substrate pricing, and instant pre-flight artwork verification.
              </p>
            </div>

            <Link
              to="/visiting-cards"
              className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 rounded-lg transition-colors shrink-0"
            >
              <span>Explore All Formats</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {productCatalog.map((prod) => {
              const IconComp = prod.icon;
              return (
                <div
                  key={prod.sku}
                  className="bg-gray-50/50 hover:bg-white border border-gray-200 rounded-2xl p-6 transition-all duration-200 hover:shadow-lg flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
                        {prod.badge}
                      </span>
                      <IconComp className="w-5 h-5 text-gray-400 group-hover:text-emerald-700 transition-colors" />
                    </div>

                    <h3 className="font-bold text-lg text-gray-900 mb-1 group-hover:text-emerald-800 transition-colors">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-gray-500 mb-4">{prod.category}</p>

                    <p className="text-xs text-gray-600 leading-relaxed mb-6">
                      {prod.description}
                    </p>

                    <div className="space-y-2 mb-6 border-t border-b border-gray-100 py-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Dimensions:</span>
                        <span className="font-mono font-medium text-gray-800">{prod.dimensions}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Stock:</span>
                        <span className="font-medium text-gray-800">{prod.paperStock}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Batch Minimum:</span>
                        <span className="font-semibold text-emerald-800">{prod.minBatch}</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between mb-4">
                      <span className="text-xs text-gray-500">From</span>
                      <span className="text-base font-extrabold text-emerald-900">{prod.basePrice}</span>
                    </div>

                    <Link
                      to={prod.link}
                      className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-all group-hover:shadow-md"
                    >
                      <span>Configure & Quote</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FEATURED CATEGORY SECTION: Visiting Cards Detail */}
      <section className="py-16 bg-gray-50 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Featured Category</span>
              </div>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                Visiting Cards Product Family
              </h2>
              <p className="text-sm text-gray-600 mt-2 max-w-2xl">
                Heavyweight 350+ GSM cardstocks with custom die-cut geometries, tactile specialty laminations, and live tier calculation.
              </p>
            </div>

            <Link
              to="/visiting-cards"
              className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-100/60 hover:bg-emerald-100 px-4 py-2.5 rounded-lg transition-colors shrink-0"
            >
              <span>View Full Category & Specs</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Shape Variant Preview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* Shape 1: Standard */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
              <div className="bg-gray-100/80 p-8 flex items-center justify-center border-b border-gray-100">
                <div className="w-44 h-28 bg-gradient-to-br from-emerald-900 to-slate-900 text-white rounded shadow-md flex flex-col justify-between p-3 border border-emerald-700/30">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono tracking-widest text-emerald-400 uppercase">90 × 54 mm</span>
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-tight">Standard Straight Cut</p>
                    <p className="text-[8px] text-gray-300">Crisp 90° Commercial Edges</p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg text-gray-900">Standard Cut</h3>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded">
                      From ₹1.30/ea
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    The corporate benchmark. Sharp 90° guillotine trimmed edges on heavy 350 GSM art board.
                  </p>
                </div>
                <Link
                  to="/visiting-cards/visiting-cards"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Configure Standard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Shape 2: Rounded Corner */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
              <div className="bg-gray-100/80 p-8 flex items-center justify-center border-b border-gray-100">
                <div className="w-44 h-28 bg-gradient-to-br from-[#1b3d2b] to-[#0f2318] text-white rounded-2xl shadow-md flex flex-col justify-between p-3 border border-emerald-600/30">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono tracking-widest text-emerald-300 uppercase">Radius 6mm</span>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-tight">Rounded Corners</p>
                    <p className="text-[8px] text-emerald-200/80">Die-Cut Smooth Edges</p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg text-gray-900">Rounded Corner</h3>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded">
                      From ₹1.60/ea
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    Hydraulically die-cut with smooth 6mm radius corners to prevent wallet fraying and provide a tactile premium feel.
                  </p>
                </div>
                <Link
                  to="/visiting-cards/visiting-cards"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Configure Rounded</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Shape 3: Square */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
              <div className="bg-gray-100/80 p-8 flex items-center justify-center border-b border-gray-100">
                <div className="w-32 h-32 bg-gradient-to-br from-slate-900 to-emerald-950 text-white rounded shadow-md flex flex-col justify-between p-3 border border-emerald-600/30">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono tracking-widest text-emerald-400 uppercase">65 × 65 mm</span>
                    <Square className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold tracking-tight">Square Format</p>
                    <p className="text-[8px] text-gray-300">Modern Creative Symmetry</p>
                  </div>
                </div>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg text-gray-900">Square Format</h3>
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded">
                      From ₹1.60/ea
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    65x65mm contemporary symmetry favored by design agencies, architects, photographers, and luxury boutiques.
                  </p>
                </div>
                <Link
                  to="/visiting-cards/visiting-cards"
                  className="w-full inline-flex items-center justify-center gap-2 text-xs font-bold bg-[#173424] hover:bg-[#122b1d] text-white py-2.5 px-4 rounded-xl transition-colors"
                >
                  <span>Configure Square</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Finishes & Materials Highlights */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-xs">
            <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
              <BadgePercent className="w-4 h-4 text-emerald-700" />
              <span>Full Customization Spec Sheet Available</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Paper Stocks</span>
                <span className="text-gray-500 leading-tight block">Standard 350 GSM, 100/120 GSM Bond, 130/170 GSM Art Paper</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Finishes</span>
                <span className="text-gray-500 leading-tight block">Velvet Matte, Glossy UV, Spot UV Gloss, Raised Foil Metallic</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">Batch Tiers</span>
                <span className="text-gray-500 leading-tight block">500, 1,000, 2,000, 3,000+ units with automatic sliding scale discounts</span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg">
                <span className="font-bold text-gray-900 block mb-1">File Ingestion</span>
                <span className="text-gray-500 leading-tight block">Direct PDF/PNG/JPG uploads with 300 DPI dynamic pre-flight verification</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRINT PROCESS WORKFLOW STRIP */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">How PixelToPieces Works</h2>
            <p className="text-xs text-gray-500 mt-1">From digital vector file to physical printed batch in 3 steps.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#173424] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                1
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 mb-1">Select Product & Dimensions</h4>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Choose visiting cards, A4 letterheads, A5 flyers, or DL envelopes with custom paper weight and finish options.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#173424] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                2
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 mb-1">Upload Print-Ready File</h4>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Provide your high-resolution artwork (PDF, PNG, JPG). Stored securely via our MinIO S3-compatible pipeline.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#173424] text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                3
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900 mb-1">Press Production & Delivery</h4>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Our commercial operators produce your run with exact bleed margins and dispatch directly to your doorstep.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { 
  Moon, BarChart2, ShieldCheck, Target, Eye, EyeOff, Layers, 
  CheckCircle2, LogOut, UploadCloud, FileText, AlertCircle, RefreshCw, Server 
} from 'lucide-react';

const API_BASE = 'http://localhost:13000';

export default function App() {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem('pxp_auth_user');
  });
  const [email, setEmail] = useState<string>(() => {
    return localStorage.getItem('pxp_auth_user') || 'sabeena.viklar@gmail.com';
  });
  const [password, setPassword] = useState<string>('password123');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loginLoading, setLoginLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>('');

  // Dashboard & Product State
  const [health, setHealth] = useState<{ db: string; redis: string; minio: string } | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);
  
  // Product Configurator State
  const [selectedShape, setSelectedShape] = useState<string>('standard');
  const [selectedQuantity, setSelectedQuantity] = useState<number>(1000);
  const [pricing, setPricing] = useState<{ unit_price: number; total: number; breakdown: any } | null>(null);
  const [calcLoading, setCalcLoading] = useState<boolean>(false);

  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadedFileId, setUploadedFileId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Check health on mount or refresh
  const fetchHealth = async () => {
    setHealthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (res.ok) {
        const data = await res.json();
        setHealth(data.services);
      }
    } catch (e) {
      console.error('Health check failed', e);
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchHealth();
    }
  }, [isAuthenticated]);

  // Calculate price whenever shape or quantity changes
  useEffect(() => {
    if (!isAuthenticated) return;

    const calculatePrice = async () => {
      setCalcLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/v1/products/visiting-cards/calculate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quantity: selectedQuantity,
            options: { shape: selectedShape }
          })
        });

        if (res.ok) {
          const data = await res.json();
          setPricing(data);
        }
      } catch (err) {
        console.error('Price calculation failed', err);
      } finally {
        setCalcLoading(false);
      }
    };

    calculatePrice();
  }, [isAuthenticated, selectedShape, selectedQuantity]);

  // Handle Login
  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!email || !email.includes('@')) {
      setLoginError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 3) {
      setLoginError('Please enter your password.');
      return;
    }

    setLoginLoading(true);
    // Simulate instantaneous credential verification
    setTimeout(() => {
      localStorage.setItem('pxp_auth_user', email);
      setIsAuthenticated(true);
      setLoginLoading(false);
    }, 400);
  };

  // Handle Logout
  const handleSignOut = () => {
    localStorage.removeItem('pxp_auth_user');
    setIsAuthenticated(false);
  };

  // Handle File Upload
  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(selectedFile.type)) {
      setUploadError('Invalid format. Only PDF, PNG, and JPG files are accepted.');
      return;
    }

    if (selectedFile.size > 30 * 1024 * 1024) {
      setUploadError('File size exceeds the 30 MB limit.');
      return;
    }

    setUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await fetch(`${API_BASE}/api/v1/uploads`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        setUploadedFileId(data.fileId);
      } else {
        setUploadError(data.error || 'Failed to upload file.');
      }
    } catch (err: any) {
      setUploadError('Network error uploading file to server.');
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // RENDER: SIGN-IN SCREEN (If not logged in)
  // ==========================================
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen bg-white font-sans text-gray-900">
        {/* Left Panel */}
        <div className="hidden lg:flex flex-col justify-between w-[45%] bg-[#173424] p-12 lg:p-16 text-white relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-30">
            <svg className="absolute w-full h-full left-0 top-1/3" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M0,40 Q30,20 60,50 T100,40" fill="none" stroke="#2a5239" strokeWidth="0.5"/>
              <path d="M0,50 Q30,30 60,60 T100,50" fill="none" stroke="#2a5239" strokeWidth="0.5"/>
              <path d="M0,60 Q30,40 60,70 T100,60" fill="none" stroke="#2a5239" strokeWidth="0.5"/>
              <path d="M0,70 Q30,50 60,80 T100,70" fill="none" stroke="#2a5239" strokeWidth="0.5"/>
            </svg>
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-16">
              <div className="bg-white text-[#173424] p-1.5 rounded flex items-center justify-center">
                <Layers className="w-5 h-5 fill-current" />
              </div>
              <span className="font-bold text-2xl tracking-tight">PixelToPieces</span>
              <span className="text-xs px-2 py-0.5 rounded bg-[#254f38] text-[#8ce0b0] font-mono">v1.0</span>
            </div>

            <h1 className="text-[2.75rem] font-bold leading-tight mb-6">
              Precision print ordering<br />and production catalog.
            </h1>
            <p className="text-[#a1b8ac] mb-12 text-lg leading-relaxed max-w-md">
              In-house digital printing management for business cards, custom finishing, and real-time tier pricing.
            </p>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-[#1d422e] rounded-md border border-[#2a5239]">
                  <BarChart2 className="w-5 h-5 text-[#34d399]" />
                </div>
                <span className="font-medium text-gray-100">Live quantity tier pricing calculations</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-[#1d422e] rounded-md border border-[#2a5239]">
                  <ShieldCheck className="w-5 h-5 text-[#34d399]" />
                </div>
                <span className="font-medium text-gray-100">Direct S3/MinIO validated file ingestion</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="p-2.5 bg-[#1d422e] rounded-md border border-[#2a5239]">
                  <Target className="w-5 h-5 text-[#34d399]" />
                </div>
                <span className="font-medium text-gray-100">Standard, Rounded & Square card specs</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 text-xs text-[#718b7e] mt-20 pt-8 border-t border-[#2a5239]/50">
            PixelToPieces Production Hub ?" Connected to Local Microservices
          </div>
        </div>

        {/* Right Panel */}
        <div className="flex-1 flex flex-col items-center justify-center relative p-8">
          <div className="absolute top-6 right-8 flex items-center gap-2">
            <button className="p-2 border border-gray-200 rounded-md text-gray-500 hover:bg-gray-50 transition-colors">
              <Moon className="w-4 h-4" />
            </button>
            <div className="flex border border-gray-200 rounded-md overflow-hidden text-sm">
              <button className="px-4 py-1.5 font-semibold text-gray-700 hover:bg-gray-50 transition-colors">EN</button>
            </div>
          </div>

          <div className="w-full max-w-[400px]">
            <h2 className="text-[28px] font-bold text-[#1a2520] mb-2 tracking-tight">Sign in to Platform</h2>
            <p className="text-[#597868] mb-8 font-medium">Enter your credentials to access the production catalog.</p>

            {loginError && (
              <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleSignIn}>
              <div className="relative">
                <label className="absolute -top-2.5 left-3 bg-white px-1.5 text-xs text-gray-600 font-medium">
                  Email
                </label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full border-2 border-emerald-700 rounded-lg px-4 py-3 text-sm outline-none focus:border-emerald-800 transition-colors bg-transparent"
                  required
                />
              </div>
              
              <div className="relative">
                <input 
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition-all placeholder:text-gray-400"
                  required
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <button 
                type="submit" 
                disabled={loginLoading}
                className="w-full bg-[#173424] hover:bg-[#122b1d] text-white font-semibold py-3 rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-100 flex justify-between text-xs text-gray-500">
              <span>Ready for sign in</span>
              <span className="text-emerald-700 font-medium">Demo access enabled</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: AUTHENTICATED DASHBOARD & STOREFRONT
  // ==========================================
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-[#173424] text-white p-2 rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg text-gray-900 tracking-tight">PixelToPieces</span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Production Live
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Health status badge */}
            <div className="hidden sm:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-gray-100 border border-gray-200 text-gray-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Services:</span>
              <span className="font-mono text-[11px] font-semibold text-emerald-700">
                {health ? `DB:${health.db} ? REDIS:${health.redis} ? MINIO:${health.minio}` : 'Checking...'}
              </span>
              <button onClick={fetchHealth} title="Refresh health" className="hover:text-gray-900 ml-1">
                <RefreshCw className={`w-3 h-3 ${healthLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* User details and Logout */}
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="text-right hidden md:block">
                <div className="text-xs font-semibold text-gray-800">{email}</div>
                <div className="text-[10px] text-gray-500">Authenticated User</div>
              </div>
              <button 
                onClick={handleSignOut}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-gray-300 text-gray-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-xs font-semibold transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className="bg-[#173424] text-white rounded-2xl p-8 mb-8 relative overflow-hidden shadow-sm">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
              Phase 1 Storefront & Catalog
            </span>
            <h1 className="text-3xl font-bold mb-3 tracking-tight">Visiting Cards Customizer</h1>
            <p className="text-emerald-100/90 text-sm leading-relaxed">
              Configure your premium business cards, calculate real-time tier pricing directly from our PostgreSQL pricing engine, and upload print-ready artwork directly to MinIO storage.
            </p>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 flex items-center justify-end pr-10 pointer-events-none">
            <Layers className="w-64 h-64 text-white" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Columns: Product Configurator */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Shape Selector */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-900">1. Select Card Shape</h3>
                  <p className="text-xs text-gray-500">Choose the custom die-cut shape for your visiting cards</p>
                </div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  Trim: 89 x 51 mm
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { id: 'standard', name: 'Standard Trim', desc: 'Clean sharp corners, timeless professional finish' },
                  { id: 'rounded', name: 'Rounded Corners', desc: 'Smooth die-cut radius corners (+?0.30/unit delta)' },
                  { id: 'square', name: 'Square Cut', desc: 'Modern square profile with distinctive symmetry' }
                ].map((shape) => (
                  <button
                    key={shape.id}
                    onClick={() => setSelectedShape(shape.id)}
                    className={`p-4 rounded-xl text-left border-2 transition-all cursor-pointer ${
                      selectedShape === shape.id 
                        ? 'border-emerald-700 bg-emerald-50/50 shadow-xs' 
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-sm text-gray-900">{shape.name}</span>
                      {selectedShape === shape.id && <CheckCircle2 className="w-4 h-4 text-emerald-700" />}
                    </div>
                    <p className="text-xs text-gray-500 leading-normal">{shape.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Quantity Tier Selector */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-900">2. Select Quantity Tier</h3>
                  <p className="text-xs text-gray-500">Orders strictly step in multiples of 1,000 units</p>
                </div>
                <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                  Tiered Volume Pricing
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { qty: 1000, label: '1,000 Cards', subtitle: 'Standard Minimum Order' },
                  { qty: 2000, label: '2,000 Cards', subtitle: 'Volume Discount Tier' }
                ].map((tier) => (
                  <button
                    key={tier.qty}
                    onClick={() => setSelectedQuantity(tier.qty)}
                    className={`p-4 rounded-xl text-left border-2 transition-all cursor-pointer ${
                      selectedQuantity === tier.qty 
                        ? 'border-emerald-700 bg-emerald-50/50 shadow-xs' 
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-base font-bold text-gray-900">{tier.label}</span>
                      {selectedQuantity === tier.qty && <CheckCircle2 className="w-4 h-4 text-emerald-700" />}
                    </div>
                    <p className="text-xs text-emerald-700 font-medium">{tier.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Print File Uploader */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-gray-900">3. Upload Print Artwork</h3>
                  <p className="text-xs text-gray-500">Accepts PDF, PNG, JPG (Max 30MB) ?" Validated by backend API</p>
                </div>
              </div>

              {/* Spec Checklist Box */}
              <div className="mb-4 p-3.5 bg-gray-50 rounded-lg border border-gray-200 text-xs grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-gray-500 block">Trim Size:</span>
                  <span className="font-semibold text-gray-800">89 x 51 mm</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Bleed:</span>
                  <span className="font-semibold text-gray-800">3 mm all sides</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Safety Margin:</span>
                  <span className="font-semibold text-gray-800">3 mm interior</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Resolution:</span>
                  <span className="font-semibold text-gray-800">300 DPI</span>
                </div>
              </div>

              <form onSubmit={handleFileUpload} className="space-y-4">
                <label className="border-2 border-dashed border-gray-300 hover:border-emerald-700 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-50/50">
                  <UploadCloud className="w-8 h-8 text-gray-400 mb-2" />
                  <span className="text-sm font-semibold text-gray-700">
                    {selectedFile ? selectedFile.name : 'Click or drag print artwork here'}
                  </span>
                  <span className="text-xs text-gray-400 mt-1">
                    {selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : 'PDF, PNG, JPG up to 30MB'}
                  </span>
                  <input 
                    type="file" 
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                        setUploadedFileId(null);
                        setUploadError(null);
                      }
                    }}
                    className="hidden" 
                    accept=".pdf,.png,.jpg,.jpeg"
                  />
                </label>

                {uploadError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {uploadedFileId && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <div>
                      <span className="font-bold">File securely stored in MinIO: </span>
                      <span className="font-mono">{uploadedFileId}</span>
                    </div>
                  </div>
                )}

                {selectedFile && !uploadedFileId && (
                  <button
                    type="submit"
                    disabled={uploading}
                    className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-semibold py-2.5 px-4 rounded-lg text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading to Object Storage...</span>
                      </>
                    ) : (
                      <span>Upload & Attach File</span>
                    )}
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Right Column: Order Summary & Live Calculation */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-xs sticky top-24">
              <h3 className="text-base font-bold text-gray-900 pb-4 border-b border-gray-100">
                Order Summary
              </h3>

              <div className="py-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Product:</span>
                  <span className="font-semibold text-gray-900">Visiting Cards</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Shape Variant:</span>
                  <span className="font-semibold capitalize text-gray-900">{selectedShape}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Quantity:</span>
                  <span className="font-semibold text-gray-900">{selectedQuantity.toLocaleString()} units</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Unit Price:</span>
                  <span className="font-semibold text-gray-900">
                    {calcLoading ? 'Calculating...' : `?${pricing?.unit_price?.toFixed(2) || '1.30'}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Artwork Status:</span>
                  <span className={`font-semibold text-xs px-2 py-0.5 rounded ${
                    uploadedFileId 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {uploadedFileId ? 'Attached' : 'Pending Upload'}
                  </span>
                </div>
              </div>

              {/* Total Card */}
              <div className="pt-4 border-t border-gray-100 mb-6">
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-base font-bold text-gray-900">Total Price</span>
                  <span className="text-2xl font-black text-emerald-800">
                    {calcLoading ? (
                      <RefreshCw className="w-5 h-5 animate-spin inline text-gray-400" />
                    ) : (
                      `?${pricing?.total?.toLocaleString() || '1,300'}`
                    )}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400">Inclusive of base die-cut and print taxes</p>
              </div>

              <button 
                onClick={() => alert(`Order placed for ${selectedQuantity} ${selectedShape} cards! Total: ?${pricing?.total}`)}
                className="w-full bg-[#173424] hover:bg-[#122b1d] text-white font-semibold py-3 rounded-lg text-sm transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Order</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

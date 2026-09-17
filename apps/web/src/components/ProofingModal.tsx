import React, { useState } from 'react';
import {
  X,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  ShieldCheck,
  Scissors,
  CheckSquare,
  Square,
} from 'lucide-react';

export interface ProofingModalProps {
  isOpen: boolean;
  onClose: () => void;
  artworkUrl?: string | null;
  productName: string;
  sku?: string | null;
  trimWidthMm?: number;
  trimHeightMm?: number;
  bleedMm?: number;
  onApproved?: () => void;
}

export const ProofingModal: React.FC<ProofingModalProps> = ({
  isOpen,
  onClose,
  artworkUrl,
  productName,
  sku = 'VISITING_CARD',
  trimWidthMm = 85,
  trimHeightMm = 55,
  bleedMm = 3,
  onApproved,
}) => {
  const [showBleed, setShowBleed] = useState(true);
  const [showTrim, setShowTrim] = useState(true);
  const [showSafe, setShowSafe] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [hasConfirmed, setHasConfirmed] = useState(false);

  // Safe margin is typically 3mm inside the trim line
  const safeMarginMm = 3.0;

  // Bleed box dimensions
  const bleedWidthMm = trimWidthMm + 2 * bleedMm;
  const bleedHeightMm = trimHeightMm + 2 * bleedMm;

  // Safe box dimensions
  const safeWidthMm = Math.max(10, trimWidthMm - 2 * safeMarginMm);
  const safeHeightMm = Math.max(10, trimHeightMm - 2 * safeMarginMm);

  // Aspect ratio for container
  const aspectRatio = bleedWidthMm / bleedHeightMm;

  if (!isOpen) return null;

  const handleApprove = () => {
    if (!hasConfirmed) return;
    if (onApproved) onApproved();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-5xl max-h-[95vh] flex flex-col rounded-2xl bg-[#0B132B] border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0F1B3B]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Layers className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black tracking-tight text-white">Prepress Visual Proofing Canvas</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-widest font-mono">
                  {sku || 'PRINT READY'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Inspect trim alignment, safe text margins, and bleed boundaries for {productName}
              </p>
            </div>
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Controls + Canvas */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          
          {/* Left Column (8 cols): Canvas Preview Area */}
          <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#060A17] overflow-hidden">
            
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80 bg-[#0B132B]/60 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono text-slate-300 font-bold">
                  {trimWidthMm} × {trimHeightMm} mm
                </span>
                <span className="text-slate-500">&bull;</span>
                <span className="text-slate-400 font-mono">
                  Bleed: {bleedWidthMm} × {bleedHeightMm} mm (+{bleedMm}mm)
                </span>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.max(50, prev - 15))}
                  className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition-colors"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-mono font-semibold text-slate-300">{zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((prev) => Math.min(200, prev + 15))}
                  className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition-colors"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(100)}
                  className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition-colors"
                  title="Reset Zoom"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Visual Canvas Display */}
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center relative select-none">
              <div
                className="relative transition-transform duration-150 origin-center max-w-full shadow-2xl rounded-sm overflow-hidden"
                style={{
                  transform: `scale(${zoomLevel / 100})`,
                  width: `${Math.min(540, 540 * (aspectRatio >= 1 ? 1 : aspectRatio))}px`,
                  aspectRatio: `${aspectRatio}`,
                }}
              >
                {/* Artwork Background */}
                {artworkUrl ? (
                  <img
                    src={artworkUrl}
                    alt="Customer Uploaded Artwork"
                    className="w-full h-full object-cover block"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-slate-400 p-6 text-center">
                    <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
                    <span className="text-xs font-bold text-slate-200">No Artwork File Selected</span>
                    <span className="text-[11px] text-slate-400 mt-1">Upload an artwork file to inspect prepress overlays</span>
                  </div>
                )}

                {/* SVG Prepress Overlay */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox={`0 0 ${bleedWidthMm} ${bleedHeightMm}`}
                  preserveAspectRatio="none"
                >
                  {/* Outer Bleed Zone Border (Red Dashed Line) */}
                  {showBleed && (
                    <rect
                      x="0.5"
                      y="0.5"
                      width={bleedWidthMm - 1}
                      height={bleedHeightMm - 1}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="0.8"
                      strokeDasharray="3,2"
                    />
                  )}

                  {/* Finished Trim Cut Line (Cyan Solid Line) */}
                  {showTrim && (
                    <rect
                      x={bleedMm}
                      y={bleedMm}
                      width={trimWidthMm}
                      height={trimHeightMm}
                      fill="none"
                      stroke="#06B6D4"
                      strokeWidth="0.9"
                    />
                  )}

                  {/* Corner L-Shaped Polar Crop Marks */}
                  {showTrim && (
                    <g stroke="#000000" strokeWidth="0.5">
                      {/* Top-Left */}
                      <line x1={bleedMm - 2} y1={bleedMm} x2={bleedMm} y2={bleedMm} stroke="#06B6D4" />
                      <line x1={bleedMm} y1={bleedMm - 2} x2={bleedMm} y2={bleedMm} stroke="#06B6D4" />
                      {/* Top-Right */}
                      <line x1={bleedMm + trimWidthMm} y1={bleedMm} x2={bleedMm + trimWidthMm + 2} y2={bleedMm} stroke="#06B6D4" />
                      <line x1={bleedMm + trimWidthMm} y1={bleedMm - 2} x2={bleedMm + trimWidthMm} y2={bleedMm} stroke="#06B6D4" />
                      {/* Bottom-Left */}
                      <line x1={bleedMm - 2} y1={bleedMm + trimHeightMm} x2={bleedMm} y2={bleedMm + trimHeightMm} stroke="#06B6D4" />
                      <line x1={bleedMm} y1={bleedMm + trimHeightMm} x2={bleedMm} y2={bleedMm + trimHeightMm + 2} stroke="#06B6D4" />
                      {/* Bottom-Right */}
                      <line x1={bleedMm + trimWidthMm} y1={bleedMm + trimHeightMm} x2={bleedMm + trimWidthMm + 2} y2={bleedMm + trimHeightMm} stroke="#06B6D4" />
                      <line x1={bleedMm + trimWidthMm} y1={bleedMm + trimHeightMm} x2={bleedMm + trimWidthMm} y2={bleedMm + trimHeightMm + 2} stroke="#06B6D4" />
                    </g>
                  )}

                  {/* Safe Zone (Green Dashed Line) */}
                  {showSafe && (
                    <rect
                      x={bleedMm + safeMarginMm}
                      y={bleedMm + safeMarginMm}
                      width={safeWidthMm}
                      height={safeHeightMm}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="0.8"
                      strokeDasharray="2,2"
                    />
                  )}
                </svg>
              </div>
            </div>

            {/* Bottom Legend */}
            <div className="px-5 py-2.5 border-t border-slate-800 bg-[#0B132B] flex flex-wrap items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs border border-red-500 bg-red-500/20 inline-block" />
                  Red: Bleed Edge (+{bleedMm}mm)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs border border-cyan-400 bg-cyan-400/20 inline-block" />
                  Cyan: Trim Cut Line ({trimWidthMm}×{trimHeightMm}mm)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs border border-emerald-400 bg-emerald-400/20 inline-block" />
                  Green: Safe Margin Zone ({safeWidthMm}×{safeHeightMm}mm)
                </span>
              </div>
            </div>
          </div>

          {/* Right Column (4 cols): Layer Controls, Guide & Confirmation */}
          <div className="lg:col-span-4 flex flex-col justify-between p-5 gap-5 bg-[#090F21] overflow-y-auto">
            
            <div className="space-y-4">
              {/* Layer Visibility Toggles */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                  Overlay Layer Toggles
                </label>
                <div className="space-y-2">
                  {/* Bleed Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowBleed(!showBleed)}
                    className={`w-full p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-all ${
                      showBleed
                        ? 'bg-red-950/40 border-red-700/60 text-red-200'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-xs bg-red-500 inline-block" />
                      <span>Bleed Zone (+{bleedMm}mm)</span>
                    </div>
                    {showBleed ? <Eye className="w-3.5 h-3.5 text-red-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}
                  </button>

                  {/* Trim Cut Line Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowTrim(!showTrim)}
                    className={`w-full p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-all ${
                      showTrim
                        ? 'bg-cyan-950/40 border-cyan-700/60 text-cyan-200'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Scissors className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Trim Guillotine Cut Line</span>
                    </div>
                    {showTrim ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}
                  </button>

                  {/* Safe Zone Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowSafe(!showSafe)}
                    className={`w-full p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between transition-all ${
                      showSafe
                        ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Safe Text Margin (3mm inside)</span>
                    </div>
                    {showSafe ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-600" />}
                  </button>
                </div>
              </div>

              {/* Educational Prepress Guidelines */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/80 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-amber-400">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Prepress Quality Rules</span>
                </div>
                <ul className="text-[11px] text-slate-400 space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>
                    <strong className="text-slate-300">Bleed (Red):</strong> Background colors and graphics must extend fully to this edge to avoid white cutting slivers.
                  </li>
                  <li>
                    <strong className="text-slate-300">Trim (Cyan):</strong> The final cut boundary of your finished product.
                  </li>
                  <li>
                    <strong className="text-slate-300">Safe Zone (Green):</strong> Keep all crucial text, logos, contact info, and QR codes inside this box to guarantee they are never cut off.
                  </li>
                </ul>
              </div>

              {/* Physical Specs Card */}
              <div className="p-3 rounded-lg border border-slate-800 bg-slate-900 text-xs font-mono">
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Product SKU:</span>
                  <span className="text-indigo-300 font-bold">{sku}</span>
                </div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Finished Size:</span>
                  <span className="text-slate-200">{trimWidthMm} × {trimHeightMm} mm</span>
                </div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>Bleed Required:</span>
                  <span className="text-slate-200">{bleedWidthMm} × {bleedHeightMm} mm</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Resolution Target:</span>
                  <span className="text-emerald-400">300 DPI CMYK</span>
                </div>
              </div>
            </div>

            {/* Confirmation & Action */}
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <label
                onClick={() => setHasConfirmed(!hasConfirmed)}
                className="flex items-start gap-2.5 p-3 rounded-lg border border-slate-800 bg-slate-900/60 hover:bg-slate-900 cursor-pointer select-none text-xs transition-colors"
              >
                <div className="mt-0.5">
                  {hasConfirmed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-500" />
                  )}
                </div>
                <span className="text-slate-300 leading-snug">
                  I have reviewed my artwork margins, trim boundary, and safe zone.
                </span>
              </label>

              <button
                type="button"
                id="approve-proof-btn"
                disabled={!hasConfirmed}
                onClick={handleApprove}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve Visual Proof &amp; Continue</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProofingModal;

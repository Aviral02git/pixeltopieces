import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Mail, 
  MapPin, 
  Clock, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  Printer, 
  HelpCircle,
  FileCheck,
  Building,
  RefreshCw
} from 'lucide-react';

export default function ContactPage() {
  useEffect(() => {
    document.title = 'Contact Press Support | PixelToPieces';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'Contact PixelToPieces commercial printing press for custom volume quotes, pre-flight file proofing assistance, and corporate accounts.');
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    quantityRange: '1000-2500',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validation
    if (!formData.name.trim() || !formData.email.trim() || !formData.company.trim() || !formData.message.trim()) {
      setError('Please complete all required fields before submitting.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setError('Please provide a valid work email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          company: formData.company.trim(),
          quantityRange: formData.quantityRange,
          message: formData.message.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit inquiry. Please try again.');
      }

      // Submission success confirmation
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred while transmitting your inquiry. Please try again or reach out to teampixeltopieces@gmail.com.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-12 bg-gray-50 min-h-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-8">
          <Link to="/" className="hover:text-gray-900 transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="font-semibold text-gray-800">Contact Press Support</span>
        </div>

        {/* Page Header */}
        <div className="mb-12">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-100/70 border border-emerald-300/60 px-3 py-1.5 rounded-full uppercase tracking-wider mb-4">
            <Building className="w-3.5 h-3.5 text-emerald-700" />
            <span>Commercial Support & Facility Inquiries</span>
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            Connect With Our Bangalore Pressroom
          </h1>
          <p className="mt-3 text-sm sm:text-base text-gray-600 max-w-2xl font-normal leading-relaxed">
            Need custom high-volume pricing, pre-flight file proofing assistance, or specialized die-line cuts? Our commercial print specialists are on hand to support your production run.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT: Direct Contact Info Blocks */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-xs space-y-6">
              <h2 className="text-lg font-bold text-gray-900 pb-4 border-b border-gray-100">
                Press Facility Details
              </h2>

              <div className="space-y-5 text-xs">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Official Inquiries & Support</span>
                    <a 
                      href="mailto:teampixeltopieces@gmail.com" 
                      className="text-emerald-800 font-bold text-sm hover:underline mt-0.5 block"
                    >
                      teampixeltopieces@gmail.com
                    </a>
                    <span className="text-gray-500 text-[11px] mt-0.5 block">Guaranteed response within 1 business day</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Production Hub</span>
                    <span className="text-gray-900 font-bold text-xs mt-0.5 block">
                      PixelToPieces Commercial Pressroom
                    </span>
                    <span className="text-gray-500 text-[11px]">Bangalore, Karnataka, India</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold">Press Operational Hours</span>
                    <span className="text-gray-900 font-semibold text-xs mt-0.5 block">
                      Monday &ndash; Saturday: 9:00 AM &ndash; 7:00 PM IST
                    </span>
                    <span className="text-gray-500 text-[11px]">Offset shifts operate 24 hours for enterprise batches</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Assistance Capabilities Card */}
            <div className="bg-[#173424] text-emerald-50 rounded-3xl p-8 shadow-xs space-y-4">
              <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>Commercial Inquiries Supported</span>
              </h3>
              <p className="text-xs text-emerald-100/80 leading-relaxed">
                Direct consultation is available for enterprise print requirements:
              </p>
              <ul className="text-xs space-y-2.5 text-emerald-100/90 pt-1">
                <li className="flex items-center gap-2.5">
                  <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Pre-Flight CMYK & 3mm Bleed Proofing Verification</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Printer className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Custom Die-Line Geometries & Foil Embossing</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <HelpCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Enterprise Contract Retainers & Recurring Batches</span>
                </li>
              </ul>
            </div>
          </div>

          {/* RIGHT: Commercial Inquiry Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-8 sm:p-10 shadow-xs">
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight mb-2">
              Submit a Production Inquiry
            </h2>
            <p className="text-xs text-gray-500 mb-8">
              Fill out the form below with your project requirements, and our production coordinators will respond promptly.
            </p>

            {submitted ? (
              <div className="p-8 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Inquiry Received!</h3>
                <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong className="text-gray-900">{formData.name}</strong>. Our production team has received your inquiry for <strong className="text-gray-900">{formData.company}</strong> and transmitted it to our press coordinators. We will review your requirements and reply to <strong className="text-gray-900">{formData.email}</strong> within 1 business day.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({
                      name: '',
                      email: '',
                      company: '',
                      quantityRange: '1000-2500',
                      message: '',
                    });
                  }}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-emerald-800 hover:text-emerald-950 underline"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-700">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-bold text-gray-700 mb-1.5">
                      Your Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Priya Sharma"
                      className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-bold text-gray-700 mb-1.5">
                      Work Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="priya@company.com"
                      className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-company" className="block text-xs font-bold text-gray-700 mb-1.5">
                      Company / Studio Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      required
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      placeholder="e.g. Apex Design Agency"
                      className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-quantity" className="block text-xs font-bold text-gray-700 mb-1.5">
                      Target Batch Quantity
                    </label>
                    <select
                      id="contact-quantity"
                      value={formData.quantityRange}
                      onChange={(e) => setFormData({ ...formData, quantityRange: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-colors text-gray-800"
                    >
                      <option value="1000-2500">1,000 &ndash; 2,500 units (Standard Wholesale)</option>
                      <option value="2500-5000">2,500 &ndash; 5,000 units (Mid-tier Volume)</option>
                      <option value="5000-10000">5,000 &ndash; 10,000 units (Corporate Batch)</option>
                      <option value="10000+">10,000+ units (Enterprise Press Contract)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-bold text-gray-700 mb-1.5">
                    Print Specifications & Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us about your card shape, paper stock preference (350+ GSM, kraft, pearl), special finishes (Spot UV, Raised Foil), or delivery timeline..."
                    className="w-full px-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-colors resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#173424] hover:bg-[#122b1d] text-white py-3.5 px-6 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Transmitting Inquiry to Pressroom...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Production Inquiry</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

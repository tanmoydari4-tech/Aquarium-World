import { useState } from 'react';
import { MessageCircle, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { t } from '../i18n.ts';
import { subscribeNewsletter } from '../services/storeService.ts';
import type { AppView, Language, StoreSettings } from '../types.ts';

interface FooterProps {
  lang: Language;
  settings: StoreSettings;
  onNavigate: (view: AppView, opts?: { category?: string }) => void;
}

export function Footer({ lang, settings, onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setStatus('submitting');
    try {
      await subscribeNewsletter(email);
      setStatus('done');
      setEmail('');
    } catch {
      setStatus('error');
    }
  };

  const whatsappClean = settings.whatsappNumber.replace(/[^0-9]/g, '');
  const whatsappHref = `https://wa.me/${whatsappClean}?text=${encodeURIComponent(
    'Hello Aquarium World! I need assistance with aquarium fish or supplies.',
  )}`;

  return (
    <footer className="bg-[#041B2D] text-[#CBE2EE] mt-20 no-print">
      {/* Newsletter Strip */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <h2 className="font-display text-2xl font-semibold text-white tracking-tight">
              {t(lang, 'newsletterTitle')}
            </h2>
            <p className="text-sm text-[#95B9CE] mt-2 max-w-xl">
              {t(lang, 'newsletterSubtitle')}
            </p>
          </div>
          <form
            onSubmit={handleSubscribe}
            className="lg:col-span-6 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={lang === 'bn' ? 'আপনার ইমেইল লিখুন' : 'Enter your email address'}
              className="flex-1 h-11 px-4 rounded-lg bg-white/10 border border-white/15 text-sm text-white placeholder:text-[#8CB0C4] focus:outline-none focus:border-[#14B8A6]"
            />
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="h-11 px-6 rounded-lg bg-[#0EA5A4] text-white text-sm font-semibold hover:bg-[#0D9488] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {status === 'done'
                ? lang === 'bn'
                  ? 'যুক্ত হয়েছেন'
                  : 'Subscribed'
                : t(lang, 'subscribe')}
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-4">
          <div className="font-display text-2xl font-bold text-white tracking-tight">
            {settings.shopName}
          </div>
          <p className="text-sm text-[#96BBD0] leading-relaxed max-w-sm">
            {lang === 'bn' ? settings.taglineBn : settings.tagline}.{' '}
            {lang === 'bn'
              ? 'শুধুমাত্র অনুমোদিত লোকাল এলাকায় সুস্থ জীবন্ত মাছ ও প্রিমিয়াম অ্যাকোয়ারিয়াম সরঞ্জাম সরবরাহ করা হয়।'
              : 'Dedicated local aquatic studio offering quarantined freshwater fish, rimless aquariums, and precision filtration exclusively within approved local delivery zones.'}
          </p>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#14B8A6]/15 border border-[#14B8A6]/35 text-[#5EEAD4] text-sm font-medium hover:bg-[#14B8A6]/25 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            {t(lang, 'whatsappSupport')}
          </a>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            {lang === 'bn' ? 'ক্যাটাগরি' : 'Categories'}
          </h3>
          <ul className="space-y-2.5 text-sm text-[#96BBD0]">
            {[
              ['live-fish', lang === 'bn' ? 'জীবন্ত মাছ' : 'Live Aquarium Fish'],
              ['tanks', lang === 'bn' ? 'অ্যাকোয়ারিয়াম ট্যাঙ্ক' : 'Aquarium Tanks'],
              ['equipment', lang === 'bn' ? 'সরঞ্জাম ও ফিল্টার' : 'Equipment & Filters'],
              ['fish-food', lang === 'bn' ? 'মাছের খাবার' : 'Fish Food'],
              ['accessories', lang === 'bn' ? 'গাছ ও আনুষাঙ্গিক' : 'Plants & Accessories'],
            ].map(([catId, label]) => (
              <li key={catId}>
                <button
                  type="button"
                  onClick={() => onNavigate('catalog', { category: catId })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            {lang === 'bn' ? 'সহায়তা ও নীতিমালা' : 'Policies & Support'}
          </h3>
          <ul className="space-y-2.5 text-sm text-[#96BBD0]">
            {(
              [
                ['about', t(lang, 'aboutUs')],
                ['contact', t(lang, 'contactUs')],
                ['care-guide', t(lang, 'acclimationGuide')],
                ['track-order', t(lang, 'trackYourOrder')],
                ['privacy', t(lang, 'privacyPolicy')],
                ['terms', t(lang, 'termsConditions')],
                ['refund', t(lang, 'returnRefund')],
              ] as const
            ).map(([view, label]) => (
              <li key={view}>
                <button
                  type="button"
                  onClick={() => onNavigate(view)}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            {lang === 'bn' ? 'লোকাল স্টোর যোগাযোগ' : 'Local Studio Contact'}
          </h3>
          <ul className="space-y-3 text-sm text-[#96BBD0]">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#14B8A6] shrink-0 mt-0.5" />
              <span>{settings.storeAddress}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#14B8A6] shrink-0" />
              <span className="tabular-nums">{settings.supportPhone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#14B8A6] shrink-0" />
              <span>{settings.supportEmail}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7FA4B9]">
          <p>
            © {new Date().getFullYear()} {settings.shopName}.{' '}
            {lang === 'bn'
              ? 'সর্বস্বত্ব সংরক্ষিত · শুধুমাত্র লোকাল ডেলিভারি।'
              : 'All rights reserved · Local Delivery Only.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-[#8EB7CC] hover:text-white transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {lang === 'bn' ? 'অ্যাডমিন পোর্টাল' : 'Admin Portal'}
          </button>
        </div>
      </div>
    </footer>
  );
}

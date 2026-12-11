import { useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Thermometer,
} from 'lucide-react';
import { formatINR, t } from '../i18n.ts';
import { submitContactMessage } from '../services/storeService.ts';
import type {
  AppView,
  DeliveryArea,
  Language,
  Order,
  StoreSettings,
} from '../types.ts';
import { OrderTimeline } from './OrderTimeline.tsx';

interface InfoPagesProps {
  view: Extract<
    AppView,
    'track-order' | 'care-guide' | 'about' | 'contact' | 'privacy' | 'terms' | 'refund'
  >;
  lang: Language;
  settings: StoreSettings;
  deliveryAreas: DeliveryArea[];
  myOrders: Order[];
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function InfoPages({
  view,
  lang,
  settings,
  deliveryAreas,
  myOrders,
  isSignedIn,
  onSignIn,
}: InfoPagesProps) {
  const [searchOrderNo, setSearchOrderNo] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  if (view === 'track-order') {
    const matched = searchOrderNo.trim()
      ? myOrders.filter((o) =>
          o.orderNumber.toLowerCase().includes(searchOrderNo.trim().toLowerCase()),
        )
      : myOrders;

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#041B2D]">
            {t(lang, 'trackYourOrder')}
          </h1>
          <p className="text-sm text-[#547287] mt-1">
            {lang === 'bn'
              ? 'আপনার লোকাল অ্যাকোয়ারিয়াম অর্ডারের বর্তমান অবস্থান দেখুন।'
              : 'View real-time local dispatch status, oxygen packing updates, and payment verification for your orders.'}
          </p>
        </div>

        {!isSignedIn ? (
          <div className="bg-white border border-[#DCE9F1] rounded-xl p-8 text-center space-y-4">
            <p className="text-sm text-[#35546B]">
              Sign in with the account used during checkout to securely view your order tracking
              timeline.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-5 py-2.5 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] cursor-pointer"
            >
              Sign In to Track Orders
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#5D7B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchOrderNo}
                onChange={(e) => setSearchOrderNo(e.target.value)}
                placeholder="Filter by Order # (e.g. AW-123456)"
                className="w-full h-11 pl-10 pr-4 rounded-lg bg-white border border-[#D4E4EE] text-sm font-mono focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            {matched.length === 0 ? (
              <div className="bg-white border border-[#DCE9F1] rounded-xl p-8 text-center text-sm text-[#547287]">
                No matching orders found in your account.
              </div>
            ) : (
              matched.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#041B2D]">
                        #{order.orderNumber}
                      </span>
                      <span className="text-xs text-[#547287] ml-3">
                        {order.areaName} ({order.pincode})
                      </span>
                    </div>
                    <span className="font-semibold text-sm text-[#041B2D] tabular-nums">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                  <OrderTimeline
                    currentStatus={order.orderStatus}
                    history={order.statusHistory}
                    lang={lang}
                  />
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  if (view === 'care-guide') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488]">
            Live Fish Welfare & Safety
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#041B2D]">
            {t(lang, 'acclimationGuide')}
          </h1>
          <p className="text-base text-[#456478] max-w-2xl leading-relaxed">
            {lang === 'bn' ? settings.liveFishGlobalNoticeBn : settings.liveFishGlobalNotice}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              step: '01. Dim Lights & Float Bag (20 Mins)',
              body: 'Turn off your aquarium light to calm new arrivals. Float the unopened oxygen bag in your aquarium water for 20 minutes to equalize temperature.',
            },
            {
              step: '02. Drip Acclimate (15–30 Mins)',
              body: 'Open the bag and slowly add half a cup of aquarium water every 5 minutes (or use airline drip tubing for Discus and shrimp) so pH and hardness equalize gently.',
            },
            {
              step: '03. Gentle Net Transfer',
              body: 'Net the fish softly into the aquarium. Discard the transport bag water — never pour shipping water directly into your home tank.',
            },
            {
              step: '04. First 24-Hour Care',
              body: 'Wait 4–6 hours before offering a small pinch of pellets. Keep lights subdued on Day 1 and confirm your filter flow is gentle for long-finned Bettas or Goldfish.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-2">
              <h2 className="font-display text-lg font-semibold text-[#041B2D]">{item.step}</h2>
              <p className="text-sm text-[#35546B] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#041B2D]">
            <MapPin className="w-5 h-5 text-[#0284C7]" />
            <h2 className="font-display text-xl font-semibold">
              Approved Local Delivery Zones & Live Fish Rules
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F4F9FC] text-xs text-[#547287] border-b border-[#DCE9F1]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Local Area</th>
                  <th className="px-4 py-3 font-semibold">PIN Codes</th>
                  <th className="px-4 py-3 font-semibold">Live Fish Status</th>
                  <th className="px-4 py-3 font-semibold">Est. Transit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF4F8]">
                {deliveryAreas
                  .filter((a) => a.isEnabled)
                  .map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-medium text-[#041B2D]">{a.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#547287]">
                        {a.pincodes.join(', ')}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        {a.liveFishAllowed ? (
                          <span className="text-[#0D9488]">
                            Allowed (+{formatINR(a.liveFishCharge)})
                          </span>
                        ) : (
                          <span className="text-[#B45309]">Dry Goods & Tanks Only</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#35546B]">{a.estimatedTime}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'about') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0D9488]">
            About {settings.shopName}
          </p>
          <h1 className="font-display text-4xl font-bold text-[#041B2D]">
            {settings.tagline}
          </h1>
          <p className="text-base text-[#35546B] leading-relaxed">
            Aquarium World was founded by passionate aquascapers and freshwater fishkeepers with a
            single standard: healthy fish and honest, local-first care. Unlike national courier
            marketplaces that box live animals for multi-day transit, we strictly serve approved
            local zones using our own trained riders and oxygen-packed containers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            {
              icon: ShieldCheck,
              title: '14-Day Quarantine',
              desc: 'Every batch is conditioned in isolated filtration racks before it reaches our catalog.',
            },
            {
              icon: Droplets,
              title: 'Water-Tested Advice',
              desc: 'Bilingual English & Bengali guidance on cycling, plants, and tank-mate compatibility.',
            },
            {
              icon: Thermometer,
              title: 'Local Care Only',
              desc: 'Same-day local doorstep handoff keeps temperature swings and fish stress near zero.',
            },
          ].map((card) => (
            <div key={card.title} className="bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-2">
              <card.icon className="w-6 h-6 text-[#0284C7]" />
              <h2 className="font-display text-base font-semibold text-[#041B2D]">{card.title}</h2>
              <p className="text-xs text-[#547287] leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === 'contact') {
    const waPhone = settings.whatsappNumber.replace(/[^0-9]/g, '');
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="font-display text-3xl font-bold text-[#041B2D]">{t(lang, 'contactUs')}</h1>
          <p className="text-sm text-[#456478] leading-relaxed">
            Questions about tank setup, fish compatibility, or local delivery PIN availability?
            Reach our aquarist desk directly.
          </p>
          <div className="space-y-3 text-sm text-[#35546B]">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0284C7] shrink-0" />
              <span>{settings.storeAddress}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[#0284C7] shrink-0" />
              <span className="font-mono">{settings.supportPhone}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-[#0284C7] shrink-0" />
              <span>{settings.supportEmail}</span>
            </div>
          </div>
          <a
            href={`https://wa.me/${waPhone}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
          >
            <MessageCircle className="w-4 h-4" />
            Chat on WhatsApp
          </a>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await submitContactMessage({
              name: contactName,
              email: contactEmail,
              phone: contactPhone,
              message: contactMessage,
            });
            setContactSent(true);
            setContactName('');
            setContactEmail('');
            setContactPhone('');
            setContactMessage('');
          }}
          className="lg:col-span-7 bg-white border border-[#DCE9F1] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#041B2D]">Send a Message</h2>
          {contactSent && (
            <div className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] p-3 text-xs font-medium text-[#115E59] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Thank you! Our local aquarium team received your inquiry.
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Your Name"
              className="h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
            />
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Phone / WhatsApp"
              className="h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm font-mono"
            />
          </div>
          <input
            type="email"
            required
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full h-11 px-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
          />
          <textarea
            rows={4}
            required
            value={contactMessage}
            onChange={(e) => setContactMessage(e.target.value)}
            placeholder="Tell us about your tank size, fish question, or order inquiry..."
            className="w-full p-3.5 rounded-lg bg-[#F8FBFD] border border-[#D4E4EE] text-sm"
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[#041B2D] text-white text-sm font-semibold hover:bg-[#0284C7] cursor-pointer"
          >
            Send Message
          </button>
        </form>
      </div>
    );
  }

  // Legal & Policy Pages
  const policyContent = {
    privacy: {
      title: t(lang, 'privacyPolicy'),
      sections: [
        [
          'Data Collection & Usage',
          'Aquarium World collects only the contact details, local street address, PIN code, and order history required to verify local delivery eligibility and fulfill your aquarium orders.',
        ],
        [
          'Account Privacy & Security',
          'Customer profiles, saved addresses, and order records are strictly isolated per authenticated user account. Payment verification happens securely on our backend and we never store card numbers.',
        ],
      ],
    },
    terms: {
      title: t(lang, 'termsConditions'),
      sections: [
        [
          'Local Delivery Scope',
          'Aquarium World exclusively operates local doorstep delivery within admin-approved zones and PIN codes. Orders outside enabled zones are not accepted.',
        ],
        [
          'Live Fish Availability',
          'Live fish availability depends on quarantine completion and safe local transit weather. Aquarium World reserves the right to pause or reschedule live fish deliveries for animal welfare.',
        ],
      ],
    },
    refund: {
      title: t(lang, 'returnRefund'),
      sections: [
        [
          'Live Fish Arrival Guarantee',
          'Please inspect all live fish in the sealed oxygen bag upon doorstep handoff with our local rider. Any verified Dead-on-Arrival (DOA) specimen reported immediately at handoff receives a 100% replacement or full refund.',
        ],
        [
          'Tanks & Equipment Returns',
          'Unused aquarium equipment, filters, lights, and sealed fish food may be returned or exchanged within 7 days of local delivery in original packaging. Glass tanks must be inspected for transit cracks at doorstep delivery.',
        ],
      ],
    },
  }[view];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <h1 className="font-display text-3xl font-bold text-[#041B2D]">{policyContent.title}</h1>
      <div className="bg-white border border-[#DCE9F1] rounded-xl p-6 sm:p-8 space-y-6">
        {policyContent.sections.map(([heading, body]) => (
          <section key={heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#041B2D]">{heading}</h2>
            <p className="text-sm text-[#35546B] leading-relaxed">{body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Car,
  CheckCircle2,
  Clock,
  Cpu,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { useParkingSlots } from '../hooks/useParkingSlots';
import { useToast } from '../context/ToastContext';

function AnimatedStat({ target, suffix = '', label }: { target: number; suffix?: string; label: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 30;
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(frame / totalFrames, 1);
      setCount(Math.round(target * progress));
      if (frame >= totalFrames) clearInterval(timer);
    }, 28);
    return () => clearInterval(timer);
  }, [target]);

  return (
    <div className="ps-card p-5 text-center border-[#2A4050]">
      <p className="font-display text-3xl sm:text-4xl font-bold text-[#A8ED65]">
        {count.toLocaleString('en-IN')}
        {suffix}
      </p>
      <p className="text-xs sm:text-sm text-[#AAB6C2] mt-1">{label}</p>
    </div>
  );
}

export function Home() {
  const { slots } = useParkingSlots();
  const { showToast } = useToast();

  const availableCount = slots.filter((s) => s.status === 'Available').length;
  const totalCount = slots.length || 6;

  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      showToast('error', 'Incomplete form', 'Please fill in your name, email, and message.');
      return;
    }
    setContactSent(true);
    showToast('success', 'Inquiry Received', 'Our ParkSmart mobility team will respond shortly.');
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-[#101820] text-white flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
        {/* Ambient radial glows */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#A8ED65]/10 blur-3xl" />
        <div className="pointer-events-none absolute top-16 right-0 w-96 h-96 rounded-full bg-[#54D6B5]/10 blur-3xl" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#172532] border border-[#2A4050] text-xs font-medium text-[#54D6B5]">
              <Sparkles className="w-3.5 h-3.5 text-[#A8ED65]" />
              <span>Real-Time Smart Parking Platform &bull; ₹30/hr Flat Rate</span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.08] tracking-tight">
              Smart Parking.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#A8ED65] to-[#54D6B5]">
                Smarter Cities.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#AAB6C2] leading-relaxed max-w-xl">
              Find available parking spaces, reserve your spot, and enjoy a hassle-free
              parking experience.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link to="/parking" className="ps-btn-primary px-6 py-3.5 text-base">
                <MapPin className="w-4 h-4" />
                Find Parking
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/register" className="ps-btn-secondary px-6 py-3.5 text-base">
                Get Started
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-[#AAB6C2]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {availableCount} of {totalCount} bays open right now
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#54D6B5]" />
                Conflict-Free Hourly Reservations
              </span>
            </div>
          </div>

          {/* Interactive SVG Smart Parking Visualization */}
          <div className="lg:col-span-6">
            <div className="ps-card p-6 sm:p-7 relative overflow-hidden border-[#2A4050] shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#54D6B5] font-semibold">
                    Live Smart Deck Preview
                  </p>
                  <h2 className="font-display font-bold text-lg text-white mt-0.5">
                    ParkSmart Hub — Level G1
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  {availableCount} Open
                </span>
              </div>

              {/* Clean schematic illustration + live status from Firestore/demoStore */}
              <div className="grid grid-cols-3 gap-3">
                {slots.slice(0, 6).map((slot) => {
                  const color =
                    slot.status === 'Available'
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : slot.status === 'Occupied'
                      ? 'border-red-500/50 bg-red-500/10 text-red-300'
                      : slot.status === 'Reserved'
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                      : 'border-slate-500/50 bg-slate-500/10 text-slate-300';

                  return (
                    <Link
                      key={slot.slotId}
                      to="/parking"
                      className={`rounded-xl border p-3.5 flex flex-col items-center justify-center gap-2 transition-transform hover:-translate-y-0.5 ${color}`}
                    >
                      <span className="font-display font-bold text-base text-white">
                        {slot.slotName}
                      </span>
                      <Car className="w-6 h-6" />
                      <span className="text-[11px] font-semibold">{slot.status}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Driving lane SVG */}
              <div className="mt-4 pt-3 border-t border-dashed border-[#2A4050] flex items-center justify-between text-xs text-[#AAB6C2]">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#A8ED65]" />
                  Atomic Reservation Lock
                </span>
                <Link to="/parking" className="text-[#A8ED65] hover:underline font-medium">
                  Inspect All Bays &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Animated Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full pb-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <AnimatedStat target={99} suffix="%" label="Booking Conflict Prevention" />
          <AnimatedStat target={30} suffix="₹/hr" label="Transparent Flat Pricing" />
          <AnimatedStat target={1200} suffix="+" label="Monthly Smart Reservations" />
          <AnimatedStat target={15} suffix=" sec" label="Average Slot Checkout" />
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 bg-[#172532]/50 border-y border-[#2A4050]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#54D6B5]">
              Platform Capabilities
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-white mt-2">
              Engineered for Effortless Urban Parking
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C2] mt-3">
              Every module is synchronized in real time to eliminate cruising, double bookings,
              and manual gate bottlenecks.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Cpu,
                title: 'Real-Time Slot Telemetry',
                desc: 'Instant Firestore listeners update green, red, and orange bay indicators across all users and admins.',
              },
              {
                icon: ShieldCheck,
                title: 'Atomic Conflict Prevention',
                desc: 'Cloud Functions transactions lock hourly blocks so two drivers can never reserve the same slot simultaneously.',
              },
              {
                icon: CalendarClock,
                title: 'Hourly Smart Scheduling',
                desc: 'Pick your exact arrival hour on the clock and duration from 1 to 12 hours with live total computation.',
              },
              {
                icon: Zap,
                title: 'Instant Cancellation & Release',
                desc: 'Cancel anytime from My Bookings and securely release reserved hourly blocks back to the pool.',
              },
              {
                icon: TrendingUp,
                title: 'Admin Revenue & Occupancy Analytics',
                desc: 'Dedicated administrator console powered by Recharts for occupancy trends, revenue, and slot management.',
              },
              {
                icon: Clock,
                title: '24/7 Digital Pass Access',
                desc: 'Every confirmed reservation receives a unique Booking ID and instant digital pass details.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="ps-card-hover p-6 space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#A8ED65]/15 border border-[#A8ED65]/30 flex items-center justify-center text-[#A8ED65]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-semibold text-lg text-white">{feat.title}</h3>
                  <p className="text-sm text-[#AAB6C2] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#A8ED65]">
              4 Simple Steps
            </span>
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-white mt-2">
              How ParkSmart Works
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Inspect Live Bays',
                desc: 'Check real-time availability across P1–P6 and filter by your date and arrival hour.',
              },
              {
                step: '02',
                title: 'Choose Time & Duration',
                desc: 'Select an on-the-hour start time and duration. Pricing calculates automatically at ₹30/hr.',
              },
              {
                step: '03',
                title: 'Confirm Reservation',
                desc: 'Submit your vehicle plate and lock your time blocks with an instant unique Booking ID.',
              },
              {
                step: '04',
                title: 'Park Stress-Free',
                desc: 'Arrive at your reserved bay, track status in My Bookings, or cancel with one click.',
              },
            ].map((item) => (
              <div key={item.step} className="ps-card p-6 relative overflow-hidden">
                <span className="font-display text-4xl font-bold text-[#A8ED65]/20">
                  {item.step}
                </span>
                <h3 className="font-display font-semibold text-lg text-white mt-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#AAB6C2] mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 bg-[#172532]/40 border-y border-[#2A4050]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#54D6B5]">
              Why Choose ParkSmart
            </span>
            <h2 className="font-display font-bold text-3xl text-white">
              Built for Drivers and Facility Operators Alike
            </h2>
            <p className="text-sm sm:text-base text-[#AAB6C2] leading-relaxed">
              Reduce fuel wasted circling blocks while giving parking operators complete control
              over slot maintenance, live occupancy, and daily revenue insights.
            </p>
            <ul className="space-y-3 pt-2">
              {[
                'Zero double-booking guaranteed via transactional block locking',
                'Clear color-coded status indicators (Green, Red, Orange)',
                'Role-separated Admin Portal protected by Firebase Custom Claims',
                'Full interactive Demo Mode works immediately even before cloud setup',
              ].map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm text-white">
                  <CheckCircle2 className="w-5 h-5 text-[#A8ED65] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="ps-card p-6 sm:p-8 space-y-5 border-[#54D6B5]/30">
            <img
              src={`${import.meta.env.BASE_URL}images/smart-parking-illustration.svg`}
              alt="ParkSmart Smart Deck Architecture"
              className="w-full rounded-xl border border-[#2A4050]"
            />
            <h3 className="font-display font-bold text-2xl text-white">
              Ready to reserve your next spot?
            </h3>
            <p className="text-sm text-[#AAB6C2]">
              Explore the interactive parking grid right now or create an account in seconds.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/parking" className="ps-btn-primary">
                Open Parking Map
              </Link>
              <Link to="/login" className="ps-btn-secondary">
                Sign In / Demo Mode
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="ps-card p-6 sm:p-8">
            <div className="text-center mb-6">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#54D6B5]">
                Get in Touch
              </span>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
                Contact ParkSmart Team
              </h2>
              <p className="text-sm text-[#AAB6C2] mt-2">
                Questions about campus deployment, smart sensors, or enterprise access? Send us a note.
              </p>
            </div>

            {contactSent ? (
              <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="font-semibold text-white">Thank you for reaching out!</p>
                <p className="text-xs text-[#AAB6C2]">
                  Your message has been logged. You can submit another inquiry anytime.
                </p>
                <button
                  type="button"
                  onClick={() => setContactSent(false)}
                  className="ps-btn-secondary text-xs"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      placeholder="Aarav Sharma"
                      className="ps-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="ps-input"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#AAB6C2] mb-1.5">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Tell us about your parking facility or inquiry..."
                    className="ps-input resize-none"
                  />
                </div>
                <button type="submit" className="ps-btn-primary w-full sm:w-auto">
                  <Send className="w-4 h-4" />
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

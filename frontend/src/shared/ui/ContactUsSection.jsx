import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from './Button';
import SpotlightCard from './SpotlightCard';
import SlidingTabs from './SlidingTabs';
import TextInput from './TextInput';
import IconSwap from './IconSwap';
import TextSwap from './TextSwap';
import SuccessCheck from './SuccessCheck';
import ScrollReveal from './ScrollReveal';
import { IconCopy, IconCheck, IconClock, IconShieldCheck } from './icons';

/**
 * Interactive Contact Us section combining transitions.dev Error Shake,
 * Sliding Tabs, Icon/Text Swap click-to-copy, and SVG Path SuccessCheck.
 */
export default function ContactUsSection() {
  const [topic, setTopic] = useState('viewer');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const channels = [
    {
      key: 'support',
      label: 'Viewer Support Desk',
      value: 'support@gursha.et',
      sub: 'Account, verification, and 15s quiz questions',
    },
    {
      key: 'brands',
      label: 'Advertiser Campaigns',
      value: 'brands@gursha.et',
      sub: 'Ethiopian business promos & Chapa escrow setup',
    },
    {
      key: 'office',
      label: 'Addis Ababa Office',
      value: '+251 11 667 0000',
      sub: 'Bole Medhanialem · Mon–Sat 8:30 AM – 6:00 PM EAT',
    },
  ];

  const handleCopy = (key, val) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!name.trim()) errs.name = 'Please enter your name';
    if (!contact.trim()) errs.contact = 'Enter your email or +251 phone number';
    if (!message.trim() || message.trim().length < 6) {
      errs.message = 'Please enter a short message (min 6 characters)';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    const code = `GRS-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedTicket({
      code,
      topicLabel:
        topic === 'viewer'
          ? 'Viewer Support'
          : topic === 'payout'
          ? 'Payout Help'
          : 'Advertiser Sales',
      contact: contact.trim(),
    });
  };

  const handleResetForm = () => {
    setSubmittedTicket(null);
    setName('');
    setContact('');
    setMessage('');
    setErrors({});
  };

  return (
    <section
      id="contact"
      className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/[0.06]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Direct Channels & SLA */}
        <ScrollReveal className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <span className="t-stagger-line text-[11px] font-bold uppercase tracking-widest text-emerald-400">
              Contact Gursha
            </span>
            <h2 className="font-display t-stagger-line t-stagger-line--2 text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.08]">
              Need help or launching a brand campaign?
            </h2>
            <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400 leading-relaxed">
              Reach our Addis Ababa support desk directly by email, phone, or the message form.
            </p>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400 pt-3 border-t border-white/[0.07]">
            <IconClock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Typical response under 2 hours · 08:00–20:00 EAT</span>
          </div>

          <div className="space-y-3">
            {channels.map((ch) => {
              const isCopied = copiedKey === ch.key;
              return (
                <motion.div
                  key={ch.key}
                  whileHover={{ y: -2 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="p-4 rounded-2xl bg-[#0e121b] border border-white/[0.07] hover:border-white/[0.16] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      {ch.label}
                    </span>
                    <span className="text-sm font-black text-white font-mono truncate block mt-0.5">
                      {ch.value}
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-0.5 truncate">
                      {ch.sub}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopy(ch.key, ch.value)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#080a0f] hover:bg-white/[0.06] border border-white/[0.08] text-xs font-bold text-slate-300 hover:text-white transition"
                  >
                    <IconSwap
                      state={isCopied ? 'b' : 'a'}
                      iconA={<IconCopy className="w-3.5 h-3.5" />}
                      iconB={<IconCheck className="w-3.5 h-3.5 text-emerald-400" />}
                    />
                    <TextSwap text={isCopied ? 'Copied' : 'Copy'} />
                  </button>
                </motion.div>
              );
            })}
          </div>
        </ScrollReveal>

        {/* Right: Interactive Form with Error Shake + Success Check */}
        <div className="lg:col-span-7">
          <SpotlightCard glowColor="emerald" className="p-6 sm:p-8 shadow-2xl">
            <AnimatePresence mode="wait">
              {submittedTicket ? (
                <motion.div
                  key="submitted"
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="py-10 text-center space-y-4"
                >
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center mx-auto shadow-[0_0_32px_rgba(16,185,129,0.4)]">
                    <SuccessCheck active={true} className="w-8 h-8" />
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-emerald-400 block">
                      Ref #{submittedTicket.code}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                      Message Received
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                      Thank you. Your <strong className="text-white">{submittedTicket.topicLabel}</strong> inquiry has been queued for{' '}
                      <span className="font-mono text-emerald-300">{submittedTicket.contact}</span>.
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleResetForm}
                    className="bg-white/[0.06] hover:bg-white/[0.1] border-white/[0.1] text-slate-200 rounded-xl"
                  >
                    Send Another Message
                  </Button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">Send Us a Message</h3>
                      <p className="text-[11px] text-slate-400">
                        Choose a topic below so the right team responds fastest.
                      </p>
                    </div>
                    <SlidingTabs
                      tabs={[
                        { id: 'viewer', label: 'Viewer' },
                        { id: 'payout', label: 'Payouts' },
                        { id: 'advertiser', label: 'Brands' },
                      ]}
                      activeId={topic}
                      onChange={setTopic}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextInput
                      label="Full Name"
                      placeholder="Abebe Bikila"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                      }}
                      error={errors.name}
                    />
                    <TextInput
                      label="Email or Phone (+251)"
                      placeholder="name@example.com or 0911..."
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value);
                        if (errors.contact) setErrors((p) => ({ ...p, contact: '' }));
                      }}
                      error={errors.contact}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Message
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Tell us how we can help..."
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) setErrors((p) => ({ ...p, message: '' }));
                      }}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-white bg-[#080a0f] placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition ${
                        errors.message
                          ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                          : 'border-white/[0.09] hover:border-white/[0.18] focus:border-emerald-500'
                      }`}
                    />
                    {errors.message && (
                      <span className="text-[11px] font-medium text-red-400">{errors.message}</span>
                    )}
                  </div>

                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      Direct Addis Ababa Desk · Or email support@gursha.et
                    </span>

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      className="font-bold text-xs px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.25)]"
                    >
                      Send Message →
                    </Button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}

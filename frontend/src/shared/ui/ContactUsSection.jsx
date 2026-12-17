import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '@/shared/i18n/LanguageContext';
import { submitSupportTicketApi } from '@/shared/api/supportApi';
import Button from './Button';
import SpotlightCard from './SpotlightCard';
import SlidingTabs from './SlidingTabs';
import TextInput from './TextInput';
import IconSwap from './IconSwap';
import TextSwap from './TextSwap';
import SuccessCheck from './SuccessCheck';
import ScrollReveal from './ScrollReveal';
import TurnstileWidget, { isTurnstileRequired } from './TurnstileWidget';
import { IconCopy, IconCheck, IconClock, IconShieldCheck } from './icons';

/**
 * Interactive Contact Us section combining transitions.dev Error Shake,
 * Sliding Tabs, Icon/Text Swap click-to-copy, and SVG Path SuccessCheck.
 */
export default function ContactUsSection() {
  const { t } = useTranslation();
  const [topic, setTopic] = useState('viewer');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const channels = t('landing.contactSection.channels');

  const handleCopy = (key, val) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = {};
    if (!name.trim()) errs.name = t('landing.contactSection.nameErr');
    if (!contact.trim()) errs.contact = t('landing.contactSection.contactErr');
    if (!message.trim() || message.trim().length < 6) {
      errs.message = t('landing.contactSection.messageErr');
    }

    if (isTurnstileRequired() && !turnstileToken) {
      errs.turnstile_token = t('auth.turnstileErr');
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await submitSupportTicketApi({
        topic,
        name: name.trim(),
        contact: contact.trim(),
        message: message.trim(),
        turnstile_token: turnstileToken,
      });
      const ticketCode = res?.data?.ticket_code || 'GRS-OPEN';
      setSubmittedTicket({
        code: ticketCode,
        topicLabel:
          topic === 'viewer'
            ? t('landing.contactSection.topicViewerLabel')
            : topic === 'payout'
            ? t('landing.contactSection.topicPayoutLabel')
            : t('landing.contactSection.topicAdvertiserLabel'),
        contact: contact.trim(),
      });
    } catch (err) {
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      if (err.response?.data?.errors) {
        const backendErrs = {};
        for (const [k, v] of Object.entries(err.response.data.errors)) {
          backendErrs[k] = Array.isArray(v) ? v[0] : v;
        }
        setErrors(backendErrs);
      } else {
        setSubmitError(err.response?.data?.message || t('landing.contactSection.sendFailedErr'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSubmittedTicket(null);
    setSubmitError('');
    setName('');
    setContact('');
    setMessage('');
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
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
              {t('landing.contactSection.eyebrow')}
            </span>
            <h2 className="font-display t-stagger-line t-stagger-line--2 text-3xl sm:text-4xl font-bold text-white tracking-tight leading-[1.08]">
              {t('landing.contactSection.title')}
            </h2>
            <p className="t-stagger-line t-stagger-line--3 text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t('landing.contactSection.subtitle')}
            </p>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-mono text-slate-400 pt-3 border-t border-white/[0.07]">
            <IconClock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t('landing.contactSection.slaLine')}</span>
          </div>

          <div className="space-y-3">
            {(Array.isArray(channels) ? channels : []).map((ch) => {
              const isCopied = copiedKey === ch.key;
              return (
                <motion.div
                  key={ch.key}
                  whileHover={{ y: -2 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="p-4 rounded-xl bg-[#111113] border border-white/[0.08] hover:border-white/[0.16] transition-colors flex items-center justify-between gap-3"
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
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#09090b] hover:bg-white/[0.06] border border-white/[0.08] text-xs font-bold text-slate-300 hover:text-white transition"
                  >
                    <IconSwap
                      state={isCopied ? 'b' : 'a'}
                      iconA={<IconCopy className="w-3.5 h-3.5" />}
                      iconB={<IconCheck className="w-3.5 h-3.5 text-emerald-400" />}
                    />
                    <TextSwap text={isCopied ? t('landing.contactSection.copiedBtn') : t('landing.contactSection.copyBtn')} />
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
                      {t('landing.contactSection.refPrefix', { code: submittedTicket.code })}
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                      {t('landing.contactSection.receivedTitle')}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                      {t('landing.contactSection.receivedBodyPrefix')}{' '}
                      <strong className="text-white">{submittedTicket.topicLabel}</strong>{' '}
                      {t('landing.contactSection.receivedBodyMid')}{' '}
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
                    {t('landing.contactSection.sendAnother')}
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
                      <h3 className="font-display text-lg font-bold text-white">
                        {t('landing.contactSection.formTitle')}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {t('landing.contactSection.formSub')}
                      </p>
                    </div>
                    <SlidingTabs
                      tabs={[
                        { id: 'viewer', label: t('landing.contactSection.tabViewer') },
                        { id: 'payout', label: t('landing.contactSection.tabPayout') },
                        { id: 'advertiser', label: t('landing.contactSection.tabBrands') },
                      ]}
                      activeId={topic}
                      onChange={setTopic}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextInput
                      label={t('landing.contactSection.nameLabel')}
                      placeholder={t('landing.contactSection.namePlaceholder')}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                      }}
                      error={errors.name}
                    />
                    <TextInput
                      label={t('landing.contactSection.contactLabel')}
                      placeholder={t('landing.contactSection.contactPlaceholder')}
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
                      {t('landing.contactSection.messageLabel')}
                    </label>
                    <textarea
                      rows={4}
                      placeholder={t('landing.contactSection.messagePlaceholder')}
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

                  {submitError && (
                    <div className="p-3 rounded-xl bg-red-950/60 border border-red-800/70 text-xs text-red-300">
                      {submitError}
                    </div>
                  )}

                  <div>
                    <TurnstileWidget
                      resetKey={turnstileResetKey}
                      onVerify={(token) => {
                        setTurnstileToken(token);
                        if (errors.turnstile_token) setErrors((p) => ({ ...p, turnstile_token: '' }));
                      }}
                      onExpire={() => setTurnstileToken('')}
                      onError={() => {
                        setTurnstileToken('');
                        setErrors((p) => ({ ...p, turnstile_token: t('auth.turnstileErr') }));
                      }}
                    />
                    {errors.turnstile_token && (
                      <p className="text-[11px] font-medium text-red-400 text-center">
                        {errors.turnstile_token}
                      </p>
                    )}
                  </div>

                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                      <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      {t('landing.contactSection.deskFooter')}
                    </span>

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      loading={submitting}
                      disabled={submitting}
                      className="font-bold text-xs px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.25)]"
                    >
                      {submitting ? t('landing.contactSection.sendingBtn') : t('landing.contactSection.sendBtn')}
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

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { updateDemographicsApi } from '../api/authApi';
import { useToast } from '@/shared/hooks';
import { Button, TextInput, Dropdown, IconShieldCheck } from '@/shared/ui';
import {
  getHomeRouteForRole,
  getPortalLabelForRole,
  getRoleDisplayTitle,
  normalizeRole,
} from '@/shared/utils';

const ETHIOPIAN_CITIES = [
  { label: 'Addis Ababa (አዲስ አበባ)', value: 'Addis Ababa' },
  { label: 'Hawassa (ሐዋሳ)', value: 'Hawassa' },
  { label: 'Adama (አዳማ)', value: 'Adama' },
  { label: 'Dire Dawa (ድሬዳዋ)', value: 'Dire Dawa' },
  { label: 'Bahir Dar (ባሕር ዳር)', value: 'Bahir Dar' },
  { label: 'Mekelle (መቐለ)', value: 'Mekelle' },
  { label: 'Gondar (ጎንደር)', value: 'Gondar' },
  { label: 'Jimma (ጅማ)', value: 'Jimma' },
];

export default function ProfileSettingsPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const role = normalizeRole(user);
  const isViewer = role === 'viewer';
  const roleLabel = getRoleDisplayTitle(role);
  const homeRoute = getHomeRouteForRole(role);
  const homeLabel = getPortalLabelForRole(role);

  const [birthDate, setBirthDate] = useState(user?.demographics?.birth_date || user?.birth_date || '');
  const [gender, setGender] = useState(user?.demographics?.gender || user?.gender || '');
  const [city, setCity] = useState(user?.demographics?.city || user?.city || 'Addis Ababa');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        birth_date: birthDate || null,
        gender: gender || null,
        city: city || null,
      };
      const response = await updateDemographicsApi(payload);
      const updatedUser = {
        ...user,
        demographics: response.data || payload,
      };
      setUser(updatedUser);
      localStorage.setItem('gursha_user', JSON.stringify(updatedUser));
      showToast(
        isViewer ? 'Profile demographics saved successfully.' : 'Account location saved.',
        'success'
      );
    } catch (err) {
      console.error('Failed to update demographics:', err);
      showToast(err?.response?.data?.message || 'Failed to save changes.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-white tracking-tight">
          {isViewer ? 'Profile & Demographics' : 'Account & Workspace Settings'}
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          {isViewer
            ? 'Manage your account profile and audience targeting parameters for tailored rewarded quests.'
            : `Review your ${roleLabel.toLowerCase()} identity details and primary Ethiopian operating city.`}
        </p>
      </div>

      {/* Account Overview Card */}
      <div className="bg-[#0e121b] rounded-3xl border border-white/[0.08] p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-slate-950 flex items-center justify-center font-black text-lg shadow-md shadow-emerald-900/40">
            {user?.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
              <span>{user?.name || roleLabel}</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                <IconShieldCheck className="w-3.5 h-3.5" />
                Verified
              </span>
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              {user?.phone || 'No phone registered'}
            </p>
          </div>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-white/[0.06] gap-2">
          <div className="text-left sm:text-right">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
              Role
            </span>
            <span className="text-xs font-bold text-emerald-400 uppercase font-mono">
              {roleLabel}
            </span>
          </div>
          {!isViewer && (
            <Link
              to={homeRoute}
              className="text-xs font-bold text-slate-300 hover:text-emerald-400 transition-colors"
            >
              Open {homeLabel} &rarr;
            </Link>
          )}
        </div>
      </div>

      {/* Actor-Specific Preferences Card */}
      {isViewer ? (
        <div className="bg-[#0e121b] rounded-3xl border border-white/[0.08] p-6 shadow-xl space-y-5">
          <div className="border-b border-white/[0.07] pb-3">
            <h3 className="font-display text-base font-bold text-white">
              Demographic Preferences
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ethiopian brands target promotions based on age, gender, and city. Complete these to match higher-reward local quests.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <TextInput
              type="date"
              label="Date of Birth (Must be at least 18 years old)"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />

            <Dropdown
              label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              options={[
                { label: 'Select Gender', value: '' },
                { label: 'Male', value: 'male' },
                { label: 'Female', value: 'female' },
              ]}
            />

            <Dropdown
              label="Primary City in Ethiopia"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              options={ETHIOPIAN_CITIES}
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={saving}
                disabled={saving}
                className="font-bold shadow-xs"
              >
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-[#0e121b] rounded-3xl border border-white/[0.08] p-6 shadow-xl space-y-5">
          <div className="border-b border-white/[0.07] pb-3">
            <h3 className="font-display text-base font-bold text-white">
              Operating Region &amp; Access Scope
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {role === 'admin'
                ? 'Admin accounts oversee system ledger parity, anti-cheat telemetry, and Telebirr/CBE Birr disbursement queues.'
                : 'Advertiser accounts fund Chapa campaign escrow pools, define recall questions, and export verified recall leads.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Dropdown
              label="Primary Operating Hub"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              options={ETHIOPIAN_CITIES}
            />

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={saving}
                disabled={saving}
                className="font-bold shadow-xs"
              >
                Save Hub Preference
              </Button>

              <Link to={homeRoute}>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  className="bg-[#080a0f] border-white/[0.1] text-slate-200 hover:text-white"
                >
                  Back to {homeLabel} &rarr;
                </Button>
              </Link>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

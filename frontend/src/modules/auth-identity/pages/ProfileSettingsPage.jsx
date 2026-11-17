import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { updateDemographicsApi } from '../api/authApi';
import { useToast } from '@/shared/hooks';
import { Button, TextInput, Dropdown, IconShieldCheck, IconUser } from '@/shared/ui';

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
      showToast('Profile demographics saved successfully.', 'success');
    } catch (err) {
      console.error('Failed to update demographics:', err);
      showToast(err?.response?.data?.message || 'Failed to update demographics.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight">
          Profile & Demographics
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Manage your account profile and audience targeting parameters for tailored rewarded campaigns.
        </p>
      </div>

      {/* Account Overview Card */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-5 shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center font-black text-lg shadow-md shadow-emerald-900/40">
            {user?.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              {user?.name || 'Viewer Account'}
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                <IconShieldCheck className="w-3 h-3 text-emerald-400" />
                Verified
              </span>
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">{user?.phone || 'No phone registered'}</p>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Role
          </span>
          <span className="text-xs font-bold text-emerald-400 uppercase font-mono">
            {user?.role || 'Viewer'}
          </span>
        </div>
      </div>

      {/* Demographics Form Card */}
      <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-5">
        <div className="border-b border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-white">Demographic Preferences</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Advertisers target promotions based on age, gender, and city. Complete these to unlock higher-reward ads.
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
    </div>
  );
}

import React, { useState } from 'react';
import { Button, Dropdown, TextInput } from '@/shared/ui';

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

export default function DemographicsForm({ initialValues = {}, onSubmit, loading = false }) {
  const [birthDate, setBirthDate] = useState(initialValues.birth_date || '');
  const [gender, setGender] = useState(initialValues.gender || '');
  const [city, setCity] = useState(initialValues.city || 'Addis Ababa');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.({
      birth_date: birthDate || null,
      gender: gender || null,
      city: city || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextInput
        type="date"
        label="Date of Birth"
        value={birthDate}
        onChange={(e) => setBirthDate(e.target.value)}
        disabled={loading}
      />
      <Dropdown
        label="Gender"
        value={gender}
        onChange={(e) => setGender(e.target.value)}
        disabled={loading}
        options={[
          { label: 'Select Gender', value: '' },
          { label: 'Male', value: 'male' },
          { label: 'Female', value: 'female' },
        ]}
      />
      <Dropdown
        label="Primary City"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        disabled={loading}
        options={ETHIOPIAN_CITIES}
      />
      <Button type="submit" loading={loading} disabled={loading} className="font-bold">
        Save Demographic Preferences
      </Button>
    </form>
  );
}

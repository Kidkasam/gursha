import React, { useState } from 'react';
import { Button, Dropdown, TextInput } from '@/shared/ui';

export default function DemographicsForm({ onSubmit }) {
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit({ birth_date: birthDate, gender, city }); }} className="flex flex-col gap-4">
      <TextInput
        type="date"
        label="Date of Birth"
        value={birthDate}
        onChange={(e) => setBirthDate(e.target.value)}
      />
      <Dropdown
        label="Gender"
        value={gender}
        onChange={(e) => setGender(e.target.value)}
        options={[
          { label: 'Male', value: 'male' },
          { label: 'Female', value: 'female' },
        ]}
      />
      <Dropdown
        label="City"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        options={[
          { label: 'Addis Ababa', value: 'Addis Ababa' },
          { label: 'Hawassa', value: 'Hawassa' },
          { label: 'Adama', value: 'Adama' },
        ]}
      />
      <Button type="submit">Save Demographics</Button>
    </form>
  );
}

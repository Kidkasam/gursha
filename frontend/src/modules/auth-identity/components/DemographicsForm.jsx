import React, { useState } from 'react';
import { Button, Dropdown } from '@/shared/ui';

export default function DemographicsForm({ onSubmit }) {
  const [ageBracket, setAgeBracket] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit({ ageBracket, gender, city }); }} className="flex flex-col gap-4">
      <Dropdown
        label="Age Bracket"
        value={ageBracket}
        onChange={(e) => setAgeBracket(e.target.value)}
        options={[
          { label: '18-24', value: '18-24' },
          { label: '25-34', value: '25-34' },
          { label: '35+', value: '35+' },
        ]}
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

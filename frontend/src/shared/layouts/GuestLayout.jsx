import React from 'react';

export default function GuestLayout({ children }) {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-emerald-600">Gursha</h1>
      </div>
      <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-md border">
        {children}
      </div>
    </div>
  );
}

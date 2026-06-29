'use client';
import { useEffect } from 'react';
export default function RootPage() {
  useEffect(() => { window.location.href = '/login-V1F.html'; }, []);
  return null;
}

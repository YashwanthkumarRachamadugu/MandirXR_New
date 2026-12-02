import { useState, useEffect } from 'react';
import { festivalsData, Festival } from '../data/festivalsData';

export const useFestival = (festivalName: string | undefined) => {
  const [festival, setFestival] = useState<Festival | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!festivalName) {
      setFestival(null);
      setLoading(false);
      return;
    }
    const match = festivalsData.find(
      (f) => f.name.toLowerCase() === festivalName.toLowerCase()
    );
    setFestival(match || null);
    setLoading(false);
  }, [festivalName]);

  return { festival, loading };
};

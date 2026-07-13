import { useMemo } from 'react';
import { deriveProjections } from '../lib/calculations.js';
import { useApp } from '../context/AppContext.jsx';

export function useFireCalc(profileOverrides) {
  const { state } = useApp();
  const profile = profileOverrides || state.profile;

  const projections = useMemo(() => {
    if (!profile) return null;
    return deriveProjections(profile);
  }, [profile]);

  return { profile, projections };
}

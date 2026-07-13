import { useCallback } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useFireCalc } from './useFireCalc.js';

export function useExport() {
  const { state } = useApp();
  const { profile, projections } = useFireCalc();

  const exportXlsx = useCallback(async () => {
    if (!profile || !projections) return;
    const { exportToExcel } = await import('../lib/exportXlsx.js');
    await exportToExcel(profile, projections, state.portfolio);
  }, [profile, projections, state.portfolio]);

  return { exportXlsx };
}

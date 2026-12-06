'use client';

import { useCallback, useEffect, useState } from 'react';
import { emptyJournalProfile, type JournalProfile } from '@/lib/journal';
import { loadJournalProfile, saveJournalProfile } from '@/lib/journal-storage';
import { getRegion, type Region } from '@/lib/regions';

const regionKey = 'bubumomo-region';

function storedRegion(): Region | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(regionKey) ?? 'null') as Partial<Region> | null;
    return saved ? getRegion(String(saved.province), String(saved.district)) : undefined;
  } catch { return undefined; }
}

/**
 * What the carer told this device about their home: the child's profile (shared with the journal) and where they live.
 * Both stay in the browser; nothing here is sent anywhere unless the carer chooses to add it to a question.
 */
export function useHousehold() {
  const [state, setState] = useState<{ ready: boolean; profile: JournalProfile; region?: Region }>({ ready: false, profile: emptyJournalProfile });

  useEffect(() => {
    let active = true;
    loadJournalProfile().catch(() => emptyJournalProfile).then((profile) => { if (active) setState({ ready: true, profile, region: storedRegion() }); });
    return () => { active = false; };
  }, []);

  const save = useCallback(async (profile: JournalProfile, region: Region | undefined) => {
    await saveJournalProfile(profile);
    try { if (region) localStorage.setItem(regionKey, JSON.stringify(region)); else localStorage.removeItem(regionKey); } catch { /* private mode: keep it for this visit only */ }
    setState({ ready: true, profile, region });
  }, []);

  return { ...state, save };
}

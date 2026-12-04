import { useEffect, useState } from 'react';

/** True on phone-width screens; follows the window as it resizes. */
export function useNarrow(query = '(max-width: 600px)') {
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return narrow;
}

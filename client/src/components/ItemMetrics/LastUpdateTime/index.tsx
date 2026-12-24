import { useLastUpdateTime } from '@/hooks/useLastUpdateTime';

export function LastUpdateTime({
  timestamp,
  short,
}: {
  timestamp: number;
  short?: boolean;
}) {
  const lastUpdate = useLastUpdateTime(timestamp, short);
  return <>{lastUpdate}</>;
}

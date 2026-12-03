import { Car, KeyRound } from 'lucide-react';
import { type FC } from 'react';
import DifficultyBadge from '@/components/DifficultyBadge';
import RoadDetails from '@/components/RoadDetails';
import { TrainItinerary } from '@/components/TrainRides';
import { getDestination, type TrainDriveLeg } from '@/data/dataset';
import { formatDistance, formatDuration } from '@/lib/format';
import { carLabel, RENTAL_COLOR } from '@/lib/styles';
import { usePreferencesStore } from '@/store/preferencesStore';

/**
 * The train to the hub, the rental car picked up there, and the drive on: each part as its own
 * itinerary would show it. `rental` says whose car the drive is in, as the day's rental decides.
 */
export const TrainDriveItinerary: FC<{ leg: TrainDriveLeg; rental: boolean }> = ({
  leg,
  rental,
}) => {
  const units = usePreferencesStore((state) => state.units);
  const hub = getDestination(leg.hub)?.name ?? leg.hub;
  const to = getDestination(leg.to)?.name ?? leg.to;
  const { drive } = leg;
  return (
    <div className="flex flex-col gap-2 text-xs">
      <TrainItinerary leg={leg.train} />
      <p className="flex items-center gap-1.5 pl-1 text-warning">
        <KeyRound className="h-3 w-3 shrink-0" />
        Pick up the {carLabel(rental).toLowerCase()} near {hub} Station: no time is counted for it
      </p>
      <p className="flex flex-wrap items-center gap-1 tabular-nums">
        <Car
          className="h-3.5 w-3.5 opacity-70"
          style={rental ? { color: RENTAL_COLOR, opacity: 1 } : undefined}
        />
        <span className="font-medium">
          {hub} → {to}
        </span>
        <span className="text-base-content/60">
          · {drive.estimated && '≈ '}
          {formatDuration(drive.winterDurationMin)} in winter ·{' '}
          {formatDistance(drive.distanceKm, units)}
        </span>
        <DifficultyBadge difficulty={drive.difficulty} estimated={drive.estimated} compact />
      </p>
      <RoadDetails leg={drive} />
    </div>
  );
};

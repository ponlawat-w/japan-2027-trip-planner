import { AlertTriangle, Car, ChevronDown, Ship, TrainFront } from 'lucide-react';
import { useMemo, useState, type FC } from 'react';
import DifficultyBadge from '@/components/DifficultyBadge';
import { FerryItinerary } from '@/components/FerryRides';
import RoadDetails from '@/components/RoadDetails';
import { TrainDriveItinerary } from '@/components/TrainDriveRides';
import { ServiceStrip, TrainItinerary, TravelModeSelect } from '@/components/TrainRides';
import { getDestination } from '@/data/dataset';
import { formatChanges, formatDistance, formatDuration } from '@/lib/format';
import { legsOf, type PlannedLeg } from '@/lib/plan';
import { carLabel, FERRY_COLOR, RENTAL_COLOR } from '@/lib/styles';
import { dayLabel } from '@/lib/trip';
import { usePlanStore, useTrip } from '@/store/planStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { ferryDrives, type Difficulty } from '@/types/data';
import { cn } from '@/utils/cn';

/** The leg's one-line figures for the way it is travelled. */
const LegFigures: FC<{ planned: PlannedLeg }> = ({ planned }) => {
  const units = usePreferencesStore((state) => state.units);
  const { road, train, ferry, trainDrive } = planned;
  if (planned.mode === 'train-drive' && trainDrive) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-base-content/60 tabular-nums">
        <TrainFront className="h-3.5 w-3.5 shrink-0 opacity-70" />
        <Car
          className="h-3.5 w-3.5 shrink-0 opacity-70"
          style={planned.rental ? { color: RENTAL_COLOR, opacity: 1 } : undefined}
        />
        {trainDrive.drive.estimated && '≈ '}
        {formatDuration(trainDrive.durationMin)} · {formatDistance(trainDrive.distanceKm, units)} ·{' '}
        <ServiceStrip leg={trainDrive.train} /> to {getDestination(trainDrive.hub)?.name}, then{' '}
        {carLabel(planned.rental).toLowerCase()}
      </span>
    );
  }
  if (planned.mode === 'ferry' && ferry) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-base-content/60 tabular-nums">
        <Ship className="h-3.5 w-3.5 shrink-0" style={{ color: FERRY_COLOR }} />
        {formatDuration(ferry.durationMin)} · {formatDistance(ferry.distanceKm, units)} ·{' '}
        {ferry.crossing.line}
      </span>
    );
  }
  if (planned.mode === 'train' && train) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-base-content/60 tabular-nums">
        <TrainFront className="h-3.5 w-3.5 shrink-0 opacity-70" />
        {formatDuration(train.durationMin)} · {formatDistance(train.distanceKm, units)} ·{' '}
        <ServiceStrip leg={train} /> {formatChanges(train)}
      </span>
    );
  }
  if (!road) return null;
  return (
    <span className="flex items-center gap-1.5 text-xs text-base-content/60 tabular-nums">
      <Car
        className="h-3.5 w-3.5 shrink-0 opacity-70"
        style={planned.rental ? { color: RENTAL_COLOR, opacity: 1 } : undefined}
      />
      <span>
        {carLabel(planned.rental)} · {road.estimated && '≈ '}
        {formatDistance(road.distanceKm, units)} · {formatDuration(road.winterDurationMin)}
        {road.winterDurationMin !== road.durationMin && (
          <span className="text-base-content/40"> ({formatDuration(road.durationMin)} dry)</span>
        )}
      </span>
    </span>
  );
};

const LegRow: FC<{ planned: PlannedLeg }> = ({ planned }) => {
  const [open, setOpen] = useState(false);
  const highlighted = usePlanStore((state) => state.highlightedLeg === planned.index);
  const setHighlightedLeg = usePlanStore((state) => state.setHighlightedLeg);
  const { road, train, ferry, trainDrive } = planned;
  const byTrain = planned.mode === 'train' && !!train;
  const byFerry = planned.mode === 'ferry' && !!ferry;
  const byTrainDrive = planned.mode === 'train-drive' && !!trainDrive;
  const byRoad = !byTrain && !byFerry && !byTrainDrive;
  // A ferry leg is as hard as the drive to or from its pier.
  const ferryDriveList = byFerry ? ferryDrives(ferry) : [];
  const ferryDifficulty =
    ferryDriveList.length > 0
      ? (Math.max(...ferryDriveList.map((drive) => drive.difficulty)) as Difficulty)
      : null;
  const from = getDestination(planned.from);
  const to = getDestination(planned.to);

  return (
    <li
      className={cn(
        'rounded-lg border transition-colors',
        highlighted ? 'border-base-content/30 bg-base-300/60' : 'border-base-300 bg-base-200/40',
      )}
      onPointerEnter={() => setHighlightedLeg(planned.index)}
      onPointerLeave={() => setHighlightedLeg(null)}
    >
      <div className="flex items-center gap-2 pr-3">
        <button
          type="button"
          className="flex min-w-0 grow items-center gap-2 py-2 pl-3 text-left"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <span className="flex min-w-0 grow flex-col">
            <span className="text-xs text-base-content/50">{dayLabel(planned.day)}</span>
            <span className="truncate text-sm font-medium">
              {from?.name ?? planned.from} → {to?.name ?? planned.to}
            </span>
            <LegFigures planned={planned} />
          </span>
          {byRoad && road?.factors.ferry && <Ship className="h-4 w-4 shrink-0 text-sky-300" />}
          {byRoad && road && road.warnings.length > 0 && (
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
          )}
          {byRoad && road && (
            <DifficultyBadge difficulty={road.difficulty} estimated={road.estimated} compact />
          )}
          {ferryDifficulty && <DifficultyBadge difficulty={ferryDifficulty} compact />}
          {byTrainDrive && (
            <DifficultyBadge
              difficulty={trainDrive.drive.difficulty}
              estimated={trainDrive.drive.estimated}
              compact
            />
          )}
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 opacity-50 transition-transform', open && 'rotate-180')}
          />
        </button>
        <TravelModeSelect planned={planned} />
      </div>
      {open && (byTrain || byFerry || byTrainDrive || road) && (
        <div className="border-t border-base-300 px-3 py-2">
          {byTrain ? (
            <TrainItinerary leg={train} />
          ) : byTrainDrive ? (
            <TrainDriveItinerary leg={trainDrive} rental={planned.rental} />
          ) : byFerry ? (
            <FerryItinerary leg={ferry} rental={planned.rental} />
          ) : (
            road && <RoadDetails leg={road} />
          )}
        </div>
      )}
    </li>
  );
};

/** Every leg, in order, with what its time and difficulty are based on a tap away. */
const LegList: FC = () => {
  const trip = useTrip();
  const legs = useMemo(() => legsOf(trip), [trip]);

  return (
    <section className="flex min-h-0 flex-col rounded-xl border border-base-300 bg-base-200/40 p-3">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-base-content/60">
        Travel
      </h2>
      {legs.length === 0 ? (
        <p className="text-sm text-base-content/50">Plan a night to see the legs.</p>
      ) : (
        <ol className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {legs.map((planned) => (
            <LegRow key={`${planned.index}-${planned.from}-${planned.to}`} planned={planned} />
          ))}
        </ol>
      )}
      <p className="mt-2 text-[11px] leading-snug text-base-content/40">
        Where a train is listed it is the default; switch any leg back to driving, or to a ferry
        where there is one. From Tokyo into the Hida loop on the day the rental starts, the default
        is the shinkansen to Nagoya and the rental car from there. Difficulty and winter times are
        estimates from road data, terrain and past Februaries. They cannot tell if a road is icy,
        closed or under chain control today: check JARTIC and the road operator before setting off.
      </p>
    </section>
  );
};

export default LegList;

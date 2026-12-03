import { Car, Ship, TrainFront } from 'lucide-react';
import { type FC, type ReactNode } from 'react';
import DifficultyBadge from '@/components/DifficultyBadge';
import { FerryItinerary } from '@/components/FerryRides';
import RoadDetails from '@/components/RoadDetails';
import { TrainDriveItinerary } from '@/components/TrainDriveRides';
import { ServiceStrip, TrainItinerary } from '@/components/TrainRides';
import { getDestination } from '@/data/dataset';
import { formatChanges, formatDistance, formatDuration } from '@/lib/format';
import { carLabel, FERRY_COLOR, RENTAL_COLOR } from '@/lib/styles';
import type { PlannedLeg } from '@/lib/plan';
import { dayLabel } from '@/lib/trip';
import { usePlanStore } from '@/store/planStore';
import { usePreferencesStore } from '@/store/preferencesStore';
import { ferryDrives, type TransportMode } from '@/types/data';
import Dialog, { DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/ui/Dialog';
import { cn } from '@/utils/cn';

const Option: FC<{
  selected: boolean;
  onSelect: () => void;
  icon: ReactNode;
  label: string;
  children: ReactNode;
}> = ({ selected, onSelect, icon, label, children }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    onClick={onSelect}
    className={cn(
      'flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-colors',
      selected
        ? 'border-info bg-info/10'
        : 'border-base-300 bg-base-100/40 hover:border-base-content/30',
    )}
  >
    <span className="flex items-center gap-1.5 text-sm font-semibold">
      {icon}
      {label}
    </span>
    {children}
  </button>
);

/**
 * One leg: how to travel it, where a train, a train then the car, or a ferry is an option, and what
 * that way involves.
 */
const TravelDialog: FC<{ planned: PlannedLeg | undefined; onClose: () => void }> = ({
  planned,
  onClose,
}) => {
  const setMode = usePlanStore((state) => state.setMode);
  const units = usePreferencesStore((state) => state.units);
  const from = planned && getDestination(planned.from);
  const to = planned && getDestination(planned.to);
  const choose = (mode: TransportMode) => planned && setMode(planned.day, mode);
  const optionCount = planned
    ? 1 + [planned.train, planned.ferry, planned.trainDrive].filter(Boolean).length
    : 1;

  return (
    <Dialog open={!!planned} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {planned && (
          <>
            <DialogHeader>
              <DialogTitle>
                {from?.name ?? planned.from} → {to?.name ?? planned.to}
              </DialogTitle>
              <DialogDescription>{dayLabel(planned.day)}</DialogDescription>
            </DialogHeader>

            {optionCount > 1 && (
              <div
                className={cn(
                  'mt-4 grid gap-2',
                  optionCount === 2
                    ? 'grid-cols-2'
                    : optionCount === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-2 sm:grid-cols-4',
                )}
                role="radiogroup"
                aria-label="How to travel"
              >
                {planned.trainDrive && (
                  <Option
                    selected={planned.mode === 'train-drive'}
                    onSelect={() => choose('train-drive')}
                    icon={
                      <>
                        <TrainFront className="h-4 w-4" />
                        <Car className="h-4 w-4" style={{ color: RENTAL_COLOR }} />
                      </>
                    }
                    label="Train + car"
                  >
                    <span className="text-lg font-semibold tabular-nums">
                      {planned.trainDrive.drive.estimated && '≈ '}
                      {formatDuration(planned.trainDrive.durationMin)}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-base-content/60">
                      <ServiceStrip leg={planned.trainDrive.train} />
                      to {getDestination(planned.trainDrive.hub)?.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-base-content/50 tabular-nums">
                      {formatDuration(planned.trainDrive.drive.winterDurationMin)} drive
                      <DifficultyBadge
                        difficulty={planned.trainDrive.drive.difficulty}
                        estimated={planned.trainDrive.drive.estimated}
                        compact
                      />
                    </span>
                  </Option>
                )}
                {planned.train && (
                  <Option
                    selected={planned.mode === 'train'}
                    onSelect={() => choose('train')}
                    icon={<TrainFront className="h-4 w-4" />}
                    label="Train"
                  >
                    <span className="text-lg font-semibold tabular-nums">
                      {formatDuration(planned.train.durationMin)}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-base-content/60">
                      <ServiceStrip leg={planned.train} />
                      {formatChanges(planned.train)}
                    </span>
                    <span className="text-xs text-base-content/50 tabular-nums">
                      {formatDistance(planned.train.distanceKm, units)} of track
                    </span>
                  </Option>
                )}
                {planned.ferry && (
                  <Option
                    selected={planned.mode === 'ferry'}
                    onSelect={() => choose('ferry')}
                    icon={<Ship className="h-4 w-4" style={{ color: FERRY_COLOR }} />}
                    label="Ferry"
                  >
                    <span className="text-lg font-semibold tabular-nums">
                      {formatDuration(planned.ferry.durationMin)}
                    </span>
                    <span className="text-xs text-base-content/60">
                      {planned.ferry.crossing.line}
                    </span>
                    <span className="text-xs text-base-content/50 tabular-nums">
                      ¥{planned.ferry.crossing.fareYen.toLocaleString()} ·{' '}
                      {formatDistance(planned.ferry.distanceKm, units)}
                    </span>
                  </Option>
                )}
                <Option
                  selected={planned.mode === 'road'}
                  onSelect={() => choose('road')}
                  icon={
                    <Car
                      className="h-4 w-4"
                      style={planned.rental ? { color: RENTAL_COLOR } : undefined}
                    />
                  }
                  label={carLabel(planned.rental)}
                >
                  {planned.road && (
                    <>
                      <span className="text-lg font-semibold tabular-nums">
                        {planned.road.estimated && '≈ '}
                        {formatDuration(planned.road.winterDurationMin)}
                      </span>
                      <DifficultyBadge
                        difficulty={planned.road.difficulty}
                        estimated={planned.road.estimated}
                        compact
                      />
                      <span className="text-xs text-base-content/50 tabular-nums">
                        {formatDistance(planned.road.distanceKm, units)} by road
                      </span>
                    </>
                  )}
                </Option>
              </div>
            )}

            <div className="mt-4">
              {planned.mode === 'train' && planned.train ? (
                <TrainItinerary leg={planned.train} />
              ) : planned.mode === 'train-drive' && planned.trainDrive ? (
                <TrainDriveItinerary leg={planned.trainDrive} rental={planned.rental} />
              ) : planned.mode === 'ferry' && planned.ferry ? (
                <>
                  <FerryItinerary leg={planned.ferry} rental={planned.rental} />
                  {ferryDrives(planned.ferry).map((drive) => (
                    <div key={`${drive.from}-${drive.to}`} className="mt-3">
                      <RoadDetails leg={{ ...drive, estimated: false }} />
                    </div>
                  ))}
                </>
              ) : (
                planned.road && (
                  <>
                    {optionCount === 1 && (
                      <p className="mb-2 text-sm tabular-nums">
                        <Car
                          className="mr-1.5 inline h-4 w-4 opacity-70"
                          style={planned.rental ? { color: RENTAL_COLOR, opacity: 1 } : undefined}
                        />
                        {carLabel(planned.rental)} · {planned.road.estimated && '≈ '}
                        {formatDuration(planned.road.winterDurationMin)} in winter ·{' '}
                        {formatDistance(planned.road.distanceKm, units)}{' '}
                        <DifficultyBadge
                          difficulty={planned.road.difficulty}
                          estimated={planned.road.estimated}
                          compact
                        />
                      </p>
                    )}
                    <RoadDetails leg={planned.road} />
                  </>
                )
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TravelDialog;

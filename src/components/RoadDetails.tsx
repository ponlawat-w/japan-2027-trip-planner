import { AlertTriangle } from 'lucide-react';
import { type FC } from 'react';
import type { Leg } from '@/data/dataset';
import {
  formatDistance,
  formatElevation,
  formatPercent,
  formatTurnRate,
  localizeText,
} from '@/lib/format';
import { usePreferencesStore } from '@/store/preferencesStore';

const Factor: FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex justify-between gap-2">
    <dt className="text-base-content/50">{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

/** What a drive's difficulty is based on, and anything to check by hand before driving it. */
const RoadDetails: FC<{ leg: Leg }> = ({ leg }) => {
  const units = usePreferencesStore((state) => state.units);
  const distance = (km: number) => formatDistance(km, units);
  const metric = units === 'metric';
  return (
    <div className="text-xs">
      {leg.warnings.length > 0 && (
        <ul className="mb-2 flex flex-col gap-1 text-warning">
          {leg.warnings.map((warning) => (
            <li key={warning} className="flex gap-1.5">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
              {localizeText(warning, units)}
            </li>
          ))}
        </ul>
      )}
      {!leg.estimated && (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2">
          <Factor label="Highest point" value={formatElevation(leg.factors.maxElevationM, units)} />
          <Factor
            label={metric ? 'Above 1,000 m' : 'Above 3,280 ft'}
            value={distance(leg.factors.kmAbove1000m)}
          />
          <Factor label="Steep (> 8%)" value={distance(leg.factors.kmSteep)} />
          <Factor
            label={metric ? 'Nights below 0 °C' : 'Nights below 32 °F'}
            value={formatPercent(leg.factors.freezeRatio)}
          />
          <Factor label="Days with snow cover" value={formatPercent(leg.factors.snowRatio)} />
          <Factor label="Snowy minor roads" value={distance(leg.factors.kmSnowyMinorRoad)} />
          <Factor label="Minor / narrow road" value={distance(leg.factors.kmMinorRoad)} />
          <Factor label="Winding" value={formatTurnRate(leg.factors.curvinessDegPerKm, units)} />
          <Factor
            label="Bridges / tunnels"
            value={`${leg.factors.bridges} / ${leg.factors.tunnels}`}
          />
          <Factor label="Tolls" value={leg.factors.toll ? 'Yes' : 'No'} />
        </dl>
      )}
    </div>
  );
};

export default RoadDetails;

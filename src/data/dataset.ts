import destinationsJson from '@data/destinations.json';
import ferryMatrixJson from '@data/ferry-matrix.json';
import matrixJson from '@data/matrix.json';
import trainMatrixJson from '@data/train-matrix.json';
import {
  legFileName,
  legKey,
  type Destination,
  type Difficulty,
  type FerryGeometry,
  type FerryLeg,
  type FerryMatrix,
  type LegGeometry,
  type LegSummary,
  type Matrix,
  type TrainGeometry,
  type TrainLeg,
  type TrainMatrix,
} from '@/types/data';

/**
 * Everything the CLI computed, bundled into the build.
 *
 * Destinations and the matrix are small and needed at once, so they are imported outright. Each
 * leg's line is its own lazily loaded chunk: only the legs on the current plan are ever fetched.
 */

export const DESTINATIONS = destinationsJson as Destination[];
const MATRIX = matrixJson as Matrix;
const TRAIN_MATRIX = trainMatrixJson as TrainMatrix;
const FERRY_MATRIX = ferryMatrixJson as FerryMatrix;

const byId = new Map(DESTINATIONS.map((destination) => [destination.id, destination]));

export const getDestination = (id: string): Destination | undefined => byId.get(id);

/** Where the trip starts on 2 February and ends on the 15th. */
export const AIRPORT: Destination = DESTINATIONS.find((d) => d.kind === 'airport') ?? {
  id: 'ngo',
  name: 'Chubu Centrair Airport (NGO)',
  nameJa: '中部国際空港',
  kind: 'airport',
  lat: 34.8599,
  lon: 136.8162,
  rating: 0,
};

/** Places a night can be spent: every destination but the airport. */
export const STAYABLE = DESTINATIONS.filter((destination) => destination.kind !== 'airport');

/**
 * A drive between two destinations: the computed leg, or a straight-line guess when the CLI has
 * not yet computed this pair (`estimated: true`), so a fresh destination is usable at once.
 */
export interface Leg extends LegSummary {
  estimated: boolean;
}

const ESTIMATE_DETOUR = 1.35;
const ESTIMATE_SPEED_KPH = 55;

const haversineKm = (a: Destination, b: Destination): number => {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

const estimates = new Map<string, Leg>();

export const getLeg = (from: string, to: string): Leg | undefined => {
  const key = legKey(from, to);
  const computed = MATRIX.legs[key];
  if (computed) return { ...computed, estimated: false };
  if (estimates.has(key)) return estimates.get(key);
  const a = byId.get(from);
  const b = byId.get(to);
  if (!a || !b) return undefined;
  const distanceKm = Math.round(haversineKm(a, b) * ESTIMATE_DETOUR);
  const durationMin = Math.round((distanceKm / ESTIMATE_SPEED_KPH) * 60);
  const estimate: Leg = {
    from,
    to,
    distanceKm,
    durationMin,
    winterDurationMin: durationMin,
    difficulty: 2 as Difficulty,
    factors: {
      maxElevationM: 0,
      kmAbove1000m: 0,
      kmSteep: 0,
      freezeRatio: 0,
      snowRatio: 0,
      kmSnowyMinorRoad: 0,
      bridges: 0,
      tunnels: 0,
      kmMinorRoad: 0,
      curvinessDegPerKm: 0,
      ferry: false,
      toll: false,
    },
    warnings: ['Not computed yet: a straight-line guess. Run `npm run cli -- compute`.'],
    computedAt: '',
    estimated: true,
  };
  estimates.set(key, estimate);
  return estimate;
};

/** The train option between two destinations, where the CLI has computed one. */
export const getTrainLeg = (from: string, to: string): TrainLeg | undefined =>
  TRAIN_MATRIX.legs[legKey(from, to)];

/**
 * The Hida loop: the mountain and Sea of Japan side of the trip, best toured by car. Its gateway
 * from Tokyo is Nagoya, where the shinkansen meets the expressways north.
 */
export const HIDA_LOOP_IDS = new Set([
  'takayama',
  'okuhida',
  'shirakawago',
  'gero',
  'fukui',
  'kanazawa',
  'biwa',
]);

const TRAIN_DRIVE_ORIGIN_ID = 'tokyo';
const TRAIN_DRIVE_HUB_ID = 'nagoya';

/**
 * A train to the hub, then a drive from there in a car picked up at the station: the leg's two
 * parts, each counted as what it is. No time is allowed for picking the car up.
 */
export interface TrainDriveLeg {
  from: string;
  to: string;
  hub: string;
  train: TrainLeg;
  drive: Leg;
  distanceKm: number;
  /** The train door to door, then the drive in winter conditions. */
  durationMin: number;
}

/**
 * Tokyo to a Hida loop destination by shinkansen to Nagoya, then by car: offered only one way, on
 * the day the rental is picked up. Undefined for any other pair.
 */
export const getTrainDriveLeg = (from: string, to: string): TrainDriveLeg | undefined => {
  if (from !== TRAIN_DRIVE_ORIGIN_ID || !HIDA_LOOP_IDS.has(to)) return undefined;
  const train = getTrainLeg(from, TRAIN_DRIVE_HUB_ID);
  const drive = getLeg(TRAIN_DRIVE_HUB_ID, to);
  if (!train || !drive) return undefined;
  return {
    from,
    to,
    hub: TRAIN_DRIVE_HUB_ID,
    train,
    drive,
    distanceKm: Math.round((train.distanceKm + drive.distanceKm) * 10) / 10,
    durationMin: train.durationMin + drive.winterDurationMin,
  };
};

/** The ferry option between two destinations, where `ferry-routes.json` lists one. */
export const getFerryLeg = (from: string, to: string): FerryLeg | undefined =>
  FERRY_MATRIX.legs[legKey(from, to)];

const geometryLoaders = import.meta.glob<LegGeometry>('../../data/legs/*/*.json', {
  import: 'default',
});
const geometries = new Map<string, Promise<LegGeometry | null>>();

export const loadLegGeometry = (from: string, to: string): Promise<LegGeometry | null> => {
  const key = legKey(from, to);
  if (!geometries.has(key)) {
    const loader = geometryLoaders[`../../data/legs/${legFileName(from, to)}`];
    geometries.set(key, loader ? loader() : Promise.resolve(null));
  }
  return geometries.get(key)!;
};

const trainGeometryLoaders = import.meta.glob<TrainGeometry>('../../data/train-legs/*/*.json', {
  import: 'default',
});
const trainGeometries = new Map<string, Promise<TrainGeometry | null>>();

export const loadTrainGeometry = (from: string, to: string): Promise<TrainGeometry | null> => {
  const key = legKey(from, to);
  if (!trainGeometries.has(key)) {
    const loader = trainGeometryLoaders[`../../data/train-legs/${legFileName(from, to)}`];
    trainGeometries.set(key, loader ? loader() : Promise.resolve(null));
  }
  return trainGeometries.get(key)!;
};

const ferryGeometryLoaders = import.meta.glob<FerryGeometry>('../../data/ferry-legs/*/*.json', {
  import: 'default',
});
const ferryGeometries = new Map<string, Promise<FerryGeometry | null>>();

export const loadFerryGeometry = (from: string, to: string): Promise<FerryGeometry | null> => {
  const key = legKey(from, to);
  if (!ferryGeometries.has(key)) {
    const loader = ferryGeometryLoaders[`../../data/ferry-legs/${legFileName(from, to)}`];
    ferryGeometries.set(key, loader ? loader() : Promise.resolve(null));
  }
  return ferryGeometries.get(key)!;
};

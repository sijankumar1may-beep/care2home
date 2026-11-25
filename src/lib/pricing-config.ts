export type VehicleType = "car" | "auto";
export type SeriveType = "careCompanionOnly" | "careCompanionWithCab";

export type CabType = "4_seater" | "7_seater" | "11_seater";

export const CAB_TYPES: CabType[] = ["4_seater", "7_seater", "11_seater"];

export const DEFAULT_CAB_TYPE: CabType = "4_seater";

export type VehiclePricingConfig = {
  baseFare: number;
  perKmRate: number;
  minimumFare: number;
  label: string;
};

export type AirportSurchargeRules = {
  applyWhenOriginIsAirport: boolean;
  applyWhenDestinationIsAirport: boolean;
};

export type RailwaySurchargeRules = {
  applyWhenOriginIsRailway: boolean;
  applyWhenDestinationIsRailway: boolean;
};

export type PricingConfig = {
  car: Record<CabType, VehiclePricingConfig>;
  auto: VehiclePricingConfig;
  careCompanionFee: number;
  careCompanionBaseTravelCharge: number;
  airportSurcharge: number;
  airportSurchargeRules: AirportSurchargeRules;
  railwaySurcharge: number;
  railwaySurchargeRules: RailwaySurchargeRules;
  careCompanionTravelChargePerKmInDayTime: number;
  careCompanionTravelChargePerKmInNightTime: number;
  care2homePlatformFee:number;
};

/** First-time user flat discount (₹) — matches DiscountPopup offer */
export const firstTimeUserDiscountAmount = 100;

const cabTypeLabels: Record<CabType, string> = {
  "4_seater": "4 Seater",
  "7_seater": "7 Seater",
  "11_seater": "11 Seater",
};

export function isValidCabType(value: unknown): value is CabType {
  return value === "4_seater" || value === "7_seater" || value === "11_seater";
}

export function getCabTypeLabel(cabType: CabType): string {
  return cabTypeLabels[cabType];
}

/**
 * Base pricing configuration (lower bound shown to customers).
 * Update values here — do not hardcode prices in UI components.
 *
 * 5 seater = previous flat Car rates; 7/11 seater scaled by seat ratio (1.4x / 2.2x).
 */
export const pricingConfig: PricingConfig = {
  car: {
    "4_seater": {
      baseFare: 150,
      perKmRate: 18,
      minimumFare: 0,
      label: "Car Service",
    },
    "7_seater": {
      baseFare: 201,
      perKmRate: 25,
      minimumFare: 0,
      label: "Car Service",
    },
    "11_seater": {
      baseFare: 251,
      perKmRate: 32,
      minimumFare: 0,
      label: "Car Service",
    },
  },
  auto: {
    baseFare: 180,
    perKmRate: 15,
    minimumFare: 0,
    label: "Auto Service",
  },
  careCompanionFee: 500,
  careCompanionBaseTravelCharge: 130,
  careCompanionTravelChargePerKmInDayTime: 5,
  careCompanionTravelChargePerKmInNightTime: 10,
  airportSurcharge: 250,
  airportSurchargeRules: {
    applyWhenOriginIsAirport: true,
    applyWhenDestinationIsAirport: true,
  },
  railwaySurcharge: 200,
  railwaySurchargeRules: {
    applyWhenOriginIsRailway: true,
    applyWhenDestinationIsRailway: true,
  },
  care2homePlatformFee:100
};

/**
 * Upper-bound pricing configuration for displayed price ranges.
 * Keeps a profit buffer while base rates remain in pricingConfig.
 */
export const pricingRangeConfig: PricingConfig = {
  car: {
    "4_seater": {
      baseFare: 301,
      perKmRate: 28,
      minimumFare: 0,
      label: "Car Service",
    },
    "7_seater": {
      baseFare: 401,
      perKmRate: 42,
      minimumFare: 0,
      label: "Car Service",
    },
    "11_seater": {
      baseFare: 460,
      perKmRate: 52,
      minimumFare: 0,
      label: "Car Service",
    },
  },
  auto: {
    baseFare: 210,
    perKmRate: 30,
    minimumFare: 0,
    label: "Auto Service",
  },
  careCompanionFee: 550,
  careCompanionBaseTravelCharge: 170,
  careCompanionTravelChargePerKmInDayTime: 5,
  careCompanionTravelChargePerKmInNightTime: 10,
  airportSurcharge: 440,
  airportSurchargeRules: {
    applyWhenOriginIsAirport: true,
    applyWhenDestinationIsAirport: true,
  },
  railwaySurcharge: 300,
  railwaySurchargeRules: {
    applyWhenOriginIsRailway: true,
    applyWhenDestinationIsRailway: true,
  },
  care2homePlatformFee:110
};

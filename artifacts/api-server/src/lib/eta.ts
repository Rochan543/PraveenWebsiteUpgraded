// Pincode-based ETA calculator
// Store is based in Tamil Nadu, India

const TN_PINCODE_RANGES = [
  [600000, 643999], // Tamil Nadu
];

const NEARBY_STATE_RANGES = [
  [500000, 535999], // Andhra Pradesh / Telangana
  [560000, 591999], // Karnataka
  [670000, 695999], // Kerala
  [603001, 605999], // Puducherry (UT)
];

const NEARBY_STATES = [
  "andhra pradesh", "telangana", "karnataka", "kerala", "puducherry", "pondicherry"
];

const LOCAL_STATE = "tamil nadu";

function pincodeInRanges(pincode: number, ranges: number[][]): boolean {
  return ranges.some(([min, max]) => pincode >= min && pincode <= max);
}

export interface EtaResult {
  expectedDeliveryDate: string; // YYYY-MM-DD
  expectedDeliveryTimeSlot: string;
  deliveryEtaSource: string;
  etaDays: number;
}

export function calculateEta(
  state: string | null,
  pincode: string | null,
  panel: string = "user"
): EtaResult {
  const stateLower = (state ?? "").toLowerCase().trim();
  const pincodeNum = pincode ? parseInt(pincode, 10) : NaN;
  const timeSlot = "10:00 AM – 6:00 PM";

  let etaDays: number;
  let etaSource: string;

  // Determine zone by state name (primary) or pincode range (fallback)
  const isLocal =
    stateLower === LOCAL_STATE ||
    (!isNaN(pincodeNum) && pincodeInRanges(pincodeNum, TN_PINCODE_RANGES));

  const isNearby =
    !isLocal && (
      NEARBY_STATES.some((s) => stateLower.includes(s)) ||
      (!isNaN(pincodeNum) && pincodeInRanges(pincodeNum, NEARBY_STATE_RANGES))
    );

  if (isLocal) {
    etaDays = panel === "wholesale" ? 2 : 1;
    etaSource = "zone_local";
  } else if (isNearby) {
    etaDays = panel === "wholesale" ? 4 : 3;
    etaSource = "zone_nearby";
  } else {
    etaDays = panel === "wholesale" ? 7 : 5;
    etaSource = "zone_distant";
  }

  const etaDate = new Date();
  // Skip Sundays
  let daysAdded = 0;
  while (daysAdded < etaDays) {
    etaDate.setDate(etaDate.getDate() + 1);
    if (etaDate.getDay() !== 0) daysAdded++; // 0 = Sunday
  }

  return {
    expectedDeliveryDate: etaDate.toISOString().split("T")[0],
    expectedDeliveryTimeSlot: timeSlot,
    deliveryEtaSource: etaSource,
    etaDays,
  };
}

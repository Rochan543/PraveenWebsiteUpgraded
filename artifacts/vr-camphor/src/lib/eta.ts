// Client-side ETA calculator (mirrors backend logic)
// Store is based in Tamil Nadu, India

const TN_PINCODE_RANGES = [[600000, 643999]];
const NEARBY_PINCODE_RANGES = [
  [500000, 535999], // Andhra Pradesh / Telangana
  [560000, 591999], // Karnataka
  [670000, 695999], // Kerala
  [603001, 605999], // Puducherry
];
const NEARBY_STATES = ["andhra pradesh", "telangana", "karnataka", "kerala", "puducherry", "pondicherry"];
const LOCAL_STATE = "tamil nadu";

function inRanges(pincode: number, ranges: number[][]): boolean {
  return ranges.some(([min, max]) => pincode >= min && pincode <= max);
}

export function calculateClientEta(
  state: string | null | undefined,
  pincode: string | null | undefined,
  panel: string = "user"
): { dateLabel: string; etaDays: number; zone: string } {
  const stateLower = (state ?? "").toLowerCase().trim();
  const pincodeNum = pincode ? parseInt(pincode, 10) : NaN;

  const isLocal =
    stateLower === LOCAL_STATE ||
    (!isNaN(pincodeNum) && inRanges(pincodeNum, TN_PINCODE_RANGES));

  const isNearby =
    !isLocal && (
      NEARBY_STATES.some((s) => stateLower.includes(s)) ||
      (!isNaN(pincodeNum) && inRanges(pincodeNum, NEARBY_PINCODE_RANGES))
    );

  let etaDays: number;
  let zone: string;

  if (isLocal) {
    etaDays = panel === "wholesale" ? 2 : 1;
    zone = "Local";
  } else if (isNearby) {
    etaDays = panel === "wholesale" ? 4 : 3;
    zone = "Nearby Region";
  } else {
    etaDays = panel === "wholesale" ? 7 : 5;
    zone = "Pan India";
  }

  // Skip Sundays
  const eta = new Date();
  let added = 0;
  while (added < etaDays) {
    eta.setDate(eta.getDate() + 1);
    if (eta.getDay() !== 0) added++;
  }

  const dateLabel = eta.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return { dateLabel, etaDays, zone };
}

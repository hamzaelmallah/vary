/** Garment measurements in cm. TODO(owner): replace with your factory's real spec sheet. */
export const TOPS_CM = [
  { size: "XS", chest: 96, length: 66, sleeve: 20 },
  { size: "S", chest: 102, length: 68, sleeve: 21 },
  { size: "M", chest: 108, length: 70, sleeve: 22 },
  { size: "L", chest: 114, length: 72, sleeve: 23 },
  { size: "XL", chest: 120, length: 74, sleeve: 24 },
  { size: "XXL", chest: 126, length: 76, sleeve: 25 },
];

export const BOTTOMS_CM = [
  { size: "XS", waist: 66, inseam: 74, length: 100 },
  { size: "S", waist: 72, inseam: 76, length: 102 },
  { size: "M", waist: 78, inseam: 78, length: 104 },
  { size: "L", waist: 84, inseam: 80, length: 106 },
  { size: "XL", waist: 90, inseam: 81, length: 108 },
  { size: "XXL", waist: 96, inseam: 82, length: 110 },
];

export const toInches = (cm: number) => Math.round((cm / 2.54) * 10) / 10;

export function isValidEmailOrPhone(value) {
  const input = value.trim();
  return /^\S+@\S+\.\S+$/.test(input) || /^\+?[\d ()-]{7,}$/.test(input);
}

export function isValidVehiclePlate(value) {
  return /^[A-Z0-9 -]{4,12}$/i.test(value.trim());
}

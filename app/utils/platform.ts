// NILAPOR di HP Android = perangkat guru saja. Fitur admin (Dapodik, Sesi Online, cetak rapor)
// tetap di laptop operator.
export const diAndroid = () => typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);

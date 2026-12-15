export function formatDateDisplay(dateValue) {
  if (!dateValue) return "";

  const isoMatch = String(dateValue).match(/^([0-9]{4})-([0-9]{2})-([0-9]{2})(?:$|T)/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }

  const slashMatch = String(dateValue).match(/^([0-9]{4})\/([0-9]{2})\/([0-9]{2})(?:$|T)/);
  if (slashMatch) {
    return `${slashMatch[3]}/${slashMatch[2]}/${slashMatch[1]}`;
  }

  return dateValue;
}

export function isIsoDateValue(dateValue) {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateValue || "");
}

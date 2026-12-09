const DEFAULT_COUNTRY = '92';

export function waDigits(phone) {
  let digits = String(phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = DEFAULT_COUNTRY + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith('3')) digits = DEFAULT_COUNTRY + digits;
  else if (!digits.startsWith(DEFAULT_COUNTRY) && digits.length <= 11) digits = DEFAULT_COUNTRY + digits;
  if (digits.length < 10 || digits.length > 15) return '';
  return digits;
}

// Click-to-send WhatsApp link. Works on phone and desktop.
export function waLink(phone, text = '') {
  const digits = waDigits(phone);
  if (!digits) return '';
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

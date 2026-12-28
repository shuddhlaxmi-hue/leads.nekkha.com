const DIAL_CODES: Record<string, string> = {
  India: '91',
  Pakistan: '92',
  Bangladesh: '880',
  Nepal: '977',
  'British Indian Ocean Territory': '246',
  Nigeria: '234',
  'United States': '1',
  'United States Minor Outlying Islands': '1',
  Albania: '355',
  Indonesia: '62',
  Algeria: '213',
  Afghanistan: '93',
  'Åland Islands': '358',
  'land Islands': '358',
  'United Kingdom': '44',
  Andorra: '376',
  Angola: '244',
  'Burkina Faso': '226',
  'United Arab Emirates': '971',
  Aruba: '297',
  Ghana: '233',
  'American Samoa': '1684',
  Canada: '1',
  China: '86',
  Kenya: '254',
  'South Africa': '27',
  Brazil: '55',
  'Saudi Arabia': '966',
  Ethiopia: '251',
  Malaysia: '60',
  Anguilla: '1264',
  Egypt: '20',
  Italy: '39',
  Benin: '229',
  Kazakhstan: '7',
  Bahrain: '973',
  'Brunei Darussalam': '673',
  Bahamas: '1242',
  'Iran, Islamic Republic Of': '98',
  'Iran, Islamic Republic of': '98',
  Togo: '228',
  Denmark: '45',
  Singapore: '65',
  'Bosnia and Herzegovina': '387',
  France: '33',
  Australia: '61',
  Israel: '972',
  Oman: '968',
  Germany: '49',
  'Antigua and Barbuda': '1268',
  Turkey: '90',
  Yemen: '967',
  Philippines: '63',
  Uganda: '256',
  Venezuela: '58',
  Mexico: '52',
  Belarus: '375',
  Portugal: '351',
  'Bouvet Island': '47',
  'Viet Nam': '84',
  Eritrea: '291',
  Morocco: '212',
};

export function fmtMoney(cents: number): string {
  const d = cents / 100;
  return d % 1 === 0
    ? d.toLocaleString('en-IN', { maximumFractionDigits: 0 })
    : d.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function toParts(d: Date | string | null): [string, string, string] | null {
  if (!d) return null;
  const iso = d instanceof Date ? d.toISOString() : d;
  const [date] = iso.split('T');
  const [y, m, dd] = date.split('-');
  return [dd, m, y];
}

export function fmtDate(d: Date | string | null): string {
  const p = toParts(d);
  return p ? p.join('/') : '—';
}

export function dialCode(country: string, mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, '');
  const code = DIAL_CODES[country];
  if (code) {
    // already carries the country code (e.g. 91XXXXXXXXXX stored with code)
    if (digits.length > 10 && digits.startsWith(code)) return '';
    return code;
  }
  if (digits.length === 10) return '91';
  return '';
}

// Display form: "+91 9120006582" / "+880 1XXXXXXXXX"
export function fmtPhone(country: string, mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, '');
  const code = dialCode(country, mobile);
  return code ? `+${code} ${digits}` : `+${digits}`;
}

// Masked form: "+91 •••••8981" — number hidden, dial code + last 4 kept
export function fmtPhoneMasked(country: string, mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, '');
  const code = dialCode(country, mobile);
  const tail = digits.slice(-4);
  return code ? `+${code} •••••${tail}` : `+•••••${tail}`;
}

export function telHref(country: string, mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, '');
  return `tel:+${dialCode(country, mobile)}${digits}`;
}

export function waHref(country: string, mobile: string): string {
  const digits = mobile.replace(/[^0-9]/g, '');
  return `https://wa.me/${dialCode(country, mobile)}${digits}`;
}

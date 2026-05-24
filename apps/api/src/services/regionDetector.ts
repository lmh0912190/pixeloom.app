import type { RegionCode } from '@mosaic/shared';
import { queryOne } from '../db/client.js';

const COUNTRY_TO_REGION: Record<string, RegionCode> = {
  VN:'EAST_ASIA',TH:'EAST_ASIA',MY:'EAST_ASIA',PH:'EAST_ASIA',ID:'EAST_ASIA',SG:'EAST_ASIA',MM:'EAST_ASIA',KH:'EAST_ASIA',LA:'EAST_ASIA',
  JP:'NE_ASIA',KR:'NE_ASIA',TW:'NE_ASIA',CN:'NE_ASIA',HK:'NE_ASIA',MO:'NE_ASIA',
  IN:'SOUTH_ASIA',BD:'SOUTH_ASIA',PK:'SOUTH_ASIA',LK:'SOUTH_ASIA',NP:'SOUTH_ASIA',BT:'SOUTH_ASIA',
  GB:'WEST_EUROPE',FR:'WEST_EUROPE',DE:'WEST_EUROPE',NL:'WEST_EUROPE',ES:'WEST_EUROPE',IT:'WEST_EUROPE',PT:'WEST_EUROPE',BE:'WEST_EUROPE',CH:'WEST_EUROPE',AT:'WEST_EUROPE',IE:'WEST_EUROPE',
  PL:'EAST_EUROPE',CZ:'EAST_EUROPE',RO:'EAST_EUROPE',HU:'EAST_EUROPE',UA:'EAST_EUROPE',BG:'EAST_EUROPE',HR:'EAST_EUROPE',SK:'EAST_EUROPE',SI:'EAST_EUROPE',
  US:'NORTH_AMERICA',CA:'NORTH_AMERICA',
  BR:'LATIN_AMERICA',MX:'LATIN_AMERICA',AR:'LATIN_AMERICA',CO:'LATIN_AMERICA',CL:'LATIN_AMERICA',PE:'LATIN_AMERICA',EC:'LATIN_AMERICA',VE:'LATIN_AMERICA',
  SA:'MIDDLE_EAST',AE:'MIDDLE_EAST',EG:'MIDDLE_EAST',TR:'MIDDLE_EAST',IR:'MIDDLE_EAST',IQ:'MIDDLE_EAST',JO:'MIDDLE_EAST',LB:'MIDDLE_EAST',
  AU:'OCEANIA',NZ:'OCEANIA',FJ:'OCEANIA',
  NG:'AFRICA',ZA:'AFRICA',KE:'AFRICA',GH:'AFRICA',ET:'AFRICA',TZ:'AFRICA',
  SE:'NORDIC',NO:'NORDIC',DK:'NORDIC',FI:'NORDIC',IS:'NORDIC',
  RU:'CIS',KZ:'CIS',UZ:'CIS',BY:'CIS',GE:'CIS',AM:'CIS',AZ:'CIS',
};

const LOCALE_TO_REGION: Record<string, RegionCode> = {
  vi:'EAST_ASIA',th:'EAST_ASIA',ms:'EAST_ASIA',id:'EAST_ASIA',fil:'EAST_ASIA',
  ja:'NE_ASIA',ko:'NE_ASIA',zh:'NE_ASIA',
  hi:'SOUTH_ASIA',bn:'SOUTH_ASIA',ur:'SOUTH_ASIA',ta:'SOUTH_ASIA',
  fr:'WEST_EUROPE',de:'WEST_EUROPE',es:'WEST_EUROPE',it:'WEST_EUROPE',nl:'WEST_EUROPE',pt:'WEST_EUROPE',
  pl:'EAST_EUROPE',cs:'EAST_EUROPE',ro:'EAST_EUROPE',hu:'EAST_EUROPE',uk:'EAST_EUROPE',bg:'EAST_EUROPE',
  ar:'MIDDLE_EAST',tr:'MIDDLE_EAST',fa:'MIDDLE_EAST',
  sv:'NORDIC',no:'NORDIC',da:'NORDIC',fi:'NORDIC',
  ru:'CIS',kk:'CIS',uz:'CIS',be:'CIS',
};

function parseCountryFromIp(_ip: string): string | null {
  // MVP: no GeoIP library. Return null → fallback to locale.
  // Production: integrate MaxMind GeoLite2 here.
  return null;
}

export async function detectRegion(
  ip: string,
  acceptLanguage: string,
  regionOverride?: string,
): Promise<RegionCode> {
  if (regionOverride) {
    const row = await queryOne<{ code: string }>(
      'SELECT code FROM region WHERE code = $1 AND is_active = true',
      [regionOverride],
    );
    if (row) return row.code as RegionCode;
  }

  const country = parseCountryFromIp(ip);
  if (country && COUNTRY_TO_REGION[country]) {
    return COUNTRY_TO_REGION[country];
  }

  const primaryLocale = (acceptLanguage || '').split(',')[0].split('-')[0].toLowerCase();
  if (LOCALE_TO_REGION[primaryLocale]) {
    return LOCALE_TO_REGION[primaryLocale];
  }

  return 'GLOBAL';
}

import {
  format_cd,
  format_default,
  format_bid,
  get_pp_url,
  get_cd_url,
  format_ed
} from './format';

export type BoundaryId =
  | 'bid'
  | 'cc'
  | 'cd'
  | 'dsny'
  | 'fb'
  | 'hc'
  | 'nta'
  | 'nycongress'
  | 'pp'
  | 'sa'
  | 'sd'
  | 'ss'
  | 'zipcode'
  | 'hd'
  | 'ibz'
  | 'uhf'
  | 'puma'
  | 'cdta'
  | 'ps'
  | 'nda'
  | 'ed'
  | 'mc'
  | 'trie';

export type Jurisdiction = 'municipal' | 'state' | 'federal';

export interface ILayer {
  /** Human-readable name, e.g. "Community District" */
  name: string;

  /** Human-readable name, plural, e.g. "Community Districts" */
  name_plural: string;

  /** Level of government the boundary belongs to, shown in the legend key */
  jurisdiction: Jurisdiction;

  /** Shown before a district's name in lists when the name is a bare number or code, e.g. "Battalion" */
  prefix?: string;

  /** Succinct definition of what this boundary represents */
  description: string;

  /** Optional 'learn more' link for the description */
  description_url?: string;

  /** API URL that returns this layer's boundaries as GeoJSON */
  apiUrl: string;

  /** Url to link to for more info */
  formatUrl?: (name: string) => string;

  /** Formatted display name of district, e.g. transforms 101 to Manhattan - 1 */
  formatContent: (name: string) => string;
}

type ILayers = {
  [key in string]: ILayer;
};

export const layers: ILayers = {
  cd: {
    name: 'Community District',
    name_plural: 'Community Districts',
    jurisdiction: 'municipal',
    description:
      'Community Boards advise on land use and zoning, participate in the city budget process, and address service delivery in their district. Their volunteer members are appointed by the Borough President and Council Members whose districts overlap with the Community District.',
    description_url: 'https://communityprofiles.planning.nyc.gov/',
    // bounds_new leaves out joint interest areas such as parks
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=cd',
    formatUrl: name => get_cd_url(name[0], name.substring(1, 3)),
    formatContent: name => format_cd(name[0], name.substring(1, 3))
  },
  cc: {
    name: 'City Council District',
    name_plural: 'City Council Districts',
    jurisdiction: 'municipal',
    prefix: 'District',
    description:
      'The New York City Council is the lawmaking body of New York City. It has 51 members from 51 council districts throughout the five boroughs. The district lines were updated in 2024.',
    description_url: 'https://council.nyc.gov/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=cc',
    formatUrl: name => `https://council.nyc.gov/district-${name}`,
    formatContent: name => format_default(name)
  },
  sa: {
    name: 'State Assembly District',
    name_plural: 'State Assembly Districts',
    jurisdiction: 'state',
    prefix: 'District',
    description:
      'The New York State Assembly is the lower house of the New York State Legislature. There are 150 seats in the Assembly.',
    description_url: 'https://nyassembly.gov/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=sa',
    formatUrl: name =>
      `https://ballotpedia.org/New_York_State_Assembly_District_${name}`,
    formatContent: name => format_default(name)
  },
  ss: {
    name: 'State Senate District',
    name_plural: 'State Senate Districts',
    jurisdiction: 'state',
    prefix: 'District',
    description:
      'The New York State Senate is the upper house of the New York State Legislature. Its members are elected to two-year terms; there are no term limits. There are 63 seats in the Senate.',
    description_url: 'https://www.nysenate.gov/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=ss',
    formatUrl: name => `https://www.nysenate.gov/district/${name}`,
    formatContent: name => format_default(name)
  },
  nycongress: {
    name: 'Congressional District',
    name_plural: 'Congressional Districts',
    jurisdiction: 'federal',
    prefix: 'District',
    description:
      'Congressional Districts are the 435 regions from which voting representatives are elected to the U.S. House of Representatives.',
    description_url: 'https://www.house.gov/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=nycongress',
    formatUrl: name => `https://www.govtrack.us/congress/members/NY/${name}`,
    formatContent: name => format_default(name)
  },
  sd: {
    name: 'School District',
    name_plural: 'School Districts',
    jurisdiction: 'municipal',
    prefix: 'District',
    description:
      'School districts are administrative areas defined by New York City Department of Education (DOE). School districts are not the same as the school zones that are used by DOE for school assignment at the elementary or middle school level.',
    description_url: 'https://www.schools.nyc.gov/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=sd',
    formatContent: name => format_default(name)
  },
  pp: {
    name: 'Police Precinct',
    name_plural: 'Police Precincts',
    jurisdiction: 'municipal',
    prefix: 'Precinct',
    description:
      'A police precinct is a geographical area patrolled by the NYPD. The term "precinct" may also refer to the main police station for such a geographical area.',
    description_url: 'https://www1.nyc.gov/site/nypd/index.page',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=pp',
    formatUrl: precinct => get_pp_url(parseInt(precinct)),
    formatContent: name => format_default(name)
  },
  ps: {
    name: 'Police Sector',
    name_plural: 'Police Sectors',
    jurisdiction: 'municipal',
    prefix: 'Sector',
    description:
      'A police sector is a subdivision of a police precinct. Each precinct approximates a neighborhood within a precinct.',
    description_url: 'https://www.nyc.gov/site/nypd/bureaus/patrol/find-your-precinct.page',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=ps',
    formatContent: name => format_default(name)
  },
  dsny: {
    name: 'Sanitation District',
    name_plural: 'Sanitation Districts',
    jurisdiction: 'municipal',
    description:
      'For operations management, the Department of Sanitation (DSNY) divides the city into 59 Sanitation Districts. The boundary for each district is congruent with the Community District boundary.',
    description_url: 'https://www1.nyc.gov/assets/dsny/site/home',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=dsny',
    formatContent: name => format_default(name)
  },
  fb: {
    name: 'Fire Battalion',
    name_plural: 'Fire Battalions',
    jurisdiction: 'municipal',
    prefix: 'Battalion',
    description:
      'A Fire Battalion consists of several fire stations and multiple fire companies, and is led by a Battalion Chief.',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=fb',
    formatContent: name => format_default(name)
  },
  hc: {
    name: 'Health Center District',
    name_plural: 'Health Center Districts',
    jurisdiction: 'municipal',
    prefix: 'District',
    description:
      'Health Center Districts are aggregates of health areas and are used for reporting health statistics. They were created by the NYC Department of Health and Mental Hygiene (DOHMH).',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=hc',
    formatContent: name => format_default(name)
  },
  uhf: {
    name: "UHF 42 Neighborhood",
    name_plural: "UHF 42 Neighborhoods",
    jurisdiction: 'municipal',
    description:
      "In the 1980s, NYC city agencies and the United Hospital Fund (UHF) defined neighborhood schemes for health research. There are versions with 34 and 42 neighborhoods. The 42-neighborhood version is included here.",
    description_url: 'https://a816-dohbesp.nyc.gov/IndicatorPublic/data-stories/geographies/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=uhf',
    formatContent: name => format_default(name)
  },
  nta: {
    name: 'Neighborhood Tabulation Area',
    name_plural: 'Neighborhood Tabulation Areas',
    jurisdiction: 'municipal',
    description:
      'Neighborhood Tabulation Areas are aggregations of census tracts, adapted as a method of presenting the U.S. Census Bureau’s American Community Survey (ACS) at the neighborhood level.',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=nta',
    formatContent: name => format_default(name)
  },
  hd: {
    name: 'Historic District',
    name_plural: 'Historic Districts',
    jurisdiction: 'municipal',
    description:
      'Historic Districts are designated by the Landmarks Preservation Commission.',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=hd',
    formatContent: name => format_default(name)
  },
  mc: {
    name: 'Municipal Court District',
    name_plural: 'Municipal Court Districts',
    jurisdiction: 'state',
    description:
      'Municipal Court Districts are the geographic areas in which municipal courts have jurisdiction.',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=mc',
    formatContent: name => format_cd(name[0], name.substring(1, 3))
  },
  bid: {
    name: 'Business Improvement District',
    name_plural: 'Business Improvement Districts',
    jurisdiction: 'municipal',
    description:
      'A Business Improvement District (BID) is a geographical area where local stakeholders oversee and fund the maintenance, improvement, and promotion of their commercial district, going above and beyond those typically provided by the city.',
    description_url: 'https://www1.nyc.gov/site/sbs/neighborhoods/bids.page',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=bid',
    formatContent: name => format_bid(name)
  },
  nda: {
    name: 'Neighborhood Development Area',
    name_plural: 'Neighborhood Development Areas',
    jurisdiction: 'municipal',
    description:
      'A Neighborhood Development Area (NDA) is a designated area where developers can receive tax incentives for building affordable housing and community facilities.',
    description_url: 'https://www.nyc.gov/site/dycd/involved/boards-and-councils/nab-nda-maps.page',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=nda',
    formatContent: name => format_cd(name[0], name.substring(1, 3)) 
  },
  ibz: {
    name: 'Industrial Business Zone',
    name_plural: 'Industrial Business Zones',
    jurisdiction: 'municipal',
    description:
      'An Industrial Business Zone (IBZ) is a geographic area that serve as safe havens for manufacturing and industrial firms.',
    description_url: 'https://edc.nyc/industry/industrial-and-manufacturing',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=ibz',
    formatContent: name => format_default(name)
  },
  puma: {
    name: 'Public Use Microdata Area',
    name_plural: 'Public Use Microdata Areas',
    jurisdiction: 'federal',
    prefix: 'PUMA',
    description:
      'The Census Bureau defines Public Use Microdata Areas (PUMAs) for the dissemination of Public Use Microdata Sample (PUMS) data. Each PUMA contains at least 100,000 people.',
    description_url: 'https://www.census.gov/programs-surveys/geography/guidance/geo-areas/pumas.html',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=puma',
    formatContent: name => format_default(name)
  },
  cdta: {
    name: 'Community District Tabulation Area',
    name_plural: 'Community District Tabulation Areas',
    jurisdiction: 'municipal',
    description:
      'Community District Tabulation Areas (CDTAs) approximate Community Districts by aggregating Census tracts. They are defined by the NYC Department of City Planning in order to report American Community Survey (ACS) data.',
    description_url: 'https://www.nyc.gov/content/planning/pages/resources/datasets/community-district-tabulation',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=cdta',
    formatContent: name => format_default(name)
  },
  zipcode: {
    name: 'ZIP Code',
    name_plural: 'ZIP Codes',
    jurisdiction: 'federal',
    description:
      'ZIP Codes are used by the United States Postal Service for coordinating mail handling, delivery, and regional post offices. ZIP Codes are not areas. The regions here are approximations created by the US Census Bureau, as published by NYC Open Data.',
    description_url: 'https://data.cityofnewyork.us/d/35j5-n34v',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=zipcode',
    formatContent: name => format_default(name) 
  },
  trie: {
    name: 'TRIE Neighborhood',
    name_plural: 'TRIE Neighborhoods',
    jurisdiction: 'municipal',
    description:
      'The Taskforce on Racial Inclusion & Equity (TRIE) initiative is run by the Civic Engagement Commission and the Mayor’s Office of Equity and Inclusion. TRIE Neighborhoods defined by ZIP Codes. A ZIP Code may belong to more than one TRIE Neighborhood.',
    description_url: 'https://www.nyc.gov/site/trie/about/neighborhoods.page',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=trie',
    formatContent: name => format_default(name)
  },
  ed: {
    name: 'Election District',
    name_plural: 'Election Districts',
    jurisdiction: 'municipal',
    prefix: 'District',
    description:
      'Election Districts are the smallest electoral units in New York City, used for the purpose of conducting elections.',
    description_url: 'https://vote.nyc/',
    apiUrl: 'https://bm-api.beta.nyc/bounds_new?id=ed',
    formatContent: name => format_ed(name)
  }
};

// The name a list shows for a district: the type's prefix, if any, then the formatted name
export function districtName(layerId: string, nameCol: string) {
  const layer = layers[layerId];
  const name = layer.formatContent(nameCol);
  return layer.prefix ? `${layer.prefix} ${name}` : name;
}

export type OwnerPhoneDetail = {
  number: string;
  type?: string;
  lineType?: string;
  carrier?: string;
  score?: number;
  reachable?: boolean;
  dnc?: boolean;
  tcpa?: boolean;
  sources?: string[];
  trestle?: { nameMatch?: boolean; grade?: string; activityScore?: number; lineType?: string; isValid?: boolean; checkedAt: string };
  verifiedOwner?: boolean;
  hiddenBad?: boolean;
  verificationNote?: string;
  lowConfidence?: boolean;
  globalDemoted?: boolean;
  /** This number is the one shown on the listing itself. */
  fromListing?: boolean;
};

export type OwnerEmailDetail = {
  sources?: string[];
  address: string;
  type?: string;
  status?: 'valid' | 'catch-all' | 'invalid' | 'unknown' | 'unverified';
  stale?: boolean;
  nameMatch?: boolean;
  differentName?: boolean;
  globalDemoted?: boolean;
};

export type OwnerPhoneDetail = {
  number: string;
  type?: string;
  lineType?: string;
  carrier?: string;
  score?: number;
  reachable?: boolean;
  dnc?: boolean;
  tcpa?: boolean;
  lowConfidence?: boolean;
  globalDemoted?: boolean;
};

export type OwnerEmailDetail = {
  address: string;
  type?: string;
  status?: 'valid' | 'catch-all' | 'invalid' | 'unknown' | 'unverified';
  stale?: boolean;
  globalDemoted?: boolean;
};

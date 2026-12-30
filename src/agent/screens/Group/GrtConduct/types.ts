export interface GrtMember {
  name: string;
  /** What the member answered, shown under the name. */
  detail: string;
  pass: boolean;
  /** Shown on the result screen when the member failed. */
  failReason?: string;
}

export interface GrtGroup {
  name: string;
  centre: string;
  /** Day the GRT was held. */
  date: string;
  reGrtFrom: string;
  /** Answers to the six group checks (true = Yes). */
  checks: boolean[];
  members: GrtMember[];
}

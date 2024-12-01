export enum StatusType {
  ACCEPTED = 'accepted',
  PENDING = 'pending',
  OLD = 'old',
}

// If you need the type string separately, you can also export it:
export type StatusTypeString = 'accepted' | 'pending' | 'old';

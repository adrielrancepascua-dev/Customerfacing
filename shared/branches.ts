/**
 * Branch ids MUST match `flower_branches.id` in the back office database.
 * Addresses / hours are display copy — confirm with the client before launch.
 */
export interface Branch {
  id: string;
  name: string;
  area: string;
  address: string;
  /** Map centre used when the customer opens the delivery pin picker. */
  lat: number;
  lng: number;
}

export const BRANCHES: Branch[] = [
  {
    id: 'branch-dagupan',
    name: 'Dagupan',
    area: 'Dagupan City, Pangasinan',
    address: 'Dagupan City, Pangasinan',
    lat: 16.0433,
    lng: 120.3333,
  },
  {
    id: 'branch-san-carlos',
    name: 'San Carlos',
    area: 'San Carlos City, Pangasinan',
    address: 'San Carlos City, Pangasinan',
    lat: 15.9281,
    lng: 120.348,
  },
  {
    id: 'branch-urdaneta',
    name: 'Urdaneta',
    area: 'Urdaneta City, Pangasinan',
    address: 'Urdaneta City, Pangasinan',
    lat: 15.9761,
    lng: 120.5711,
  },
];

export function findBranch(id: string | null | undefined): Branch | undefined {
  return BRANCHES.find((branch) => branch.id === id);
}

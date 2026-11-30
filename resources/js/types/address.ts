/** Active address reference data (Marinduque): municipality > barangay. */
export type AddressOptions = {
    municipalities: { id: number; name: string }[];
    barangays: { id: number; name: string; municipality_id: number }[];
};

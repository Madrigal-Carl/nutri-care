/** Active address reference data (Marinduque): municipality > barangay > purok. */
export type AddressOptions = {
    municipalities: { id: number; name: string }[];
    barangays: { id: number; name: string; municipality_id: number }[];
    puroks: { id: number; name: string; barangay_id: number }[];
};

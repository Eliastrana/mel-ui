export type FerryLiveStatus = {
    supported: boolean;
    enabled: boolean;
    alwaysLocation?: boolean;
    activitiesAllowed?: boolean;
    configured?: boolean;
    stopId?: 'meloysund' | 'ornes' | 'vassdalsvik' | null;
    active?: boolean;
    error?: string | null;
};
export type FerryLiveActivityModuleEvents = { onChange: (status: FerryLiveStatus) => void };

export declare const propertyKeys: {
    all: readonly ["properties"];
    detail: (id: string) => readonly ["properties", string];
    rooms: (propertyId?: string) => readonly ["rooms", {
        readonly propertyId: string | undefined;
    }];
    room: (id: string) => readonly ["rooms", "detail", string];
    sharedResources: (propertyId?: string) => readonly ["shared-resources", {
        readonly propertyId: string | undefined;
    }];
    exclusiveResources: (roomId: string) => readonly ["exclusive-resources", string];
    places: (propertyId?: string, placeType?: string) => readonly ["places", {
        readonly propertyId: string | undefined;
        readonly placeType: string | undefined;
    }];
};
export declare function useProperties(): any;
export declare function useProperty(id: string): any;
export declare function useCreateProperty(): any;
export declare function useUpdateProperty(id: string): any;
export declare function useRooms(propertyId?: string, status?: string): any;
export declare function useRoom(id: string): any;
export declare function useCreateRoom(propertyId: string): any;
export declare function useUpdateRoom(id: string, propertyId: string): any;
export declare function useSharedResources(propertyId?: string): any;
export declare function useExclusiveResources(roomId: string): any;
export declare function usePlaces(propertyId?: string, placeType?: string): any;

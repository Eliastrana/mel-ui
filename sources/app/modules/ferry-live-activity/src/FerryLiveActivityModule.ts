import { NativeModule, requireOptionalNativeModule } from 'expo';
import type { FerryLiveActivityModuleEvents, FerryLiveStatus } from './FerryLiveActivity.types';

declare class FerryLiveActivityModule extends NativeModule<FerryLiveActivityModuleEvents> {
    getStatus(): Promise<FerryLiveStatus>;
    configure(json: string): Promise<void>;
    setEnabled(enabled: boolean): Promise<void>;
    startOrUpdate(json: string): Promise<void>;
}

export default requireOptionalNativeModule<FerryLiveActivityModule>('FerryLiveActivity');

import { defaultVuetifyOptions, type VuetifyOptions } from '../plugins/options';
import { shallowReactive } from 'vue';

export interface AppStore {
  rtl: boolean;
  dark: boolean | undefined;
  locale: string;

  vuetifyOptions: VuetifyOptions;
}

const defaultAppStore: AppStore = {
  rtl: false,
  dark: undefined as boolean | undefined,
  locale: 'en',

  vuetifyOptions: defaultVuetifyOptions,
};

export const createAppStore = (overrides?: Partial<AppStore>): AppStore =>
  shallowReactive({ ...defaultAppStore, ...overrides });

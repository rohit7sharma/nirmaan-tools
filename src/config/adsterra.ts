export interface AdsterraBannerConfig {
  readonly zoneId?: string;
  readonly key: string;
  readonly format: 'iframe';
  readonly width: number;
  readonly height: number;
  readonly params: Record<string, never>;
  readonly scriptSrc: string;
  readonly enabled: boolean;
}

export interface AdsterraNativeConfig {
  readonly zoneId: string;
  readonly key: string;
  readonly containerId: string;
  readonly scriptSrc: string;
  readonly enabled: boolean;
}

export interface AdsterraSocialBarConfig {
  readonly zoneId: string;
  readonly key: string;
  readonly scriptSrc: string;
  readonly enabled: boolean;
}

export const ADSTERRA_CONFIG = {
  /** Master switch for all Adsterra ad units. Also respects Admin Dashboard global adsEnabled toggle. */
  enabled: true,

  /** Show subtle "Advertisement" disclosure label above visible ad containers. */
  showDisclosureLabel: true,

  /** Maximum viewport width (px) where the 320x50 mobile banner loads and displays. */
  mobileMaxWidthPx: 767,

  /** Timeout (ms) before releasing the sequential loader lock if a third-party script stalls. */
  loadTimeoutMs: 8000,

  /** Unit 1: Banner 300x250 (Zone ID 32989747) */
  banner300x250: {
    zoneId: '32989747',
    key: '3e19f44a0fd9b21704a4eb7838bface9',
    format: 'iframe',
    width: 300,
    height: 250,
    params: {},
    scriptSrc: 'https://bauval.org/22/3e19f44a0fd9b21704a4eb7838bface9',
    enabled: true,
  } satisfies AdsterraBannerConfig,

  /** Unit 2: Native Banner (Zone ID 32989748) */
  nativeBanner: {
    zoneId: '32989748',
    key: 'efe2a2e3e955fb82dc8c3524d913d6bf',
    containerId: 'container-efe2a2e3e955fb82dc8c3524d913d6bf',
    scriptSrc: 'https://bauval.org/21/efe2a2e3e955fb82dc8c3524d913d6bf',
    enabled: true,
  } satisfies AdsterraNativeConfig,

  /** Unit 3: Social Bar (Zone ID 32989749) — set enabled: false to disable immediately. */
  socialBar: {
    zoneId: '32989749',
    key: '9d02cbf8a59eeec24cacb9ea2a35053a',
    scriptSrc: 'https://bauval.org/14/9d02cbf8a59eeec24cacb9ea2a35053a',
    enabled: true,
  } satisfies AdsterraSocialBarConfig,

  /** Unit 4: Mobile Banner 320x50 */
  mobileBanner320x50: {
    key: '122933f9d24e0f38ec4349de1659cd8d',
    format: 'iframe',
    width: 320,
    height: 50,
    params: {},
    scriptSrc: 'https://bauval.org/22/122933f9d24e0f38ec4349de1659cd8d',
    enabled: true,
  } satisfies AdsterraBannerConfig,

  /** Central placement switches so sections can be toggled without editing page components. */
  placements: {
    homeNativeBanner: true,
    homeBanner300x250: true,
    homeMobileBanner: true,
    categoryNativeBanner: true,
    categoryMobileBanner: true,
    toolBannerBelowResult: true,
    toolNativeBelowContent: true,
    toolMobileBanner: true,
  },
} as const;

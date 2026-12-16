import type { TranslationKey } from '../../i18n/translations'

export type ControlPanelApplet = {
  id: string
  labelKey: TranslationKey
  descKey: TranslationKey
  iconSrc: string
  targetAppId: string
}

export const CONTROL_PANEL_APPLETS: readonly ControlPanelApplet[] = [
  {
    id: 'date-time',
    labelKey: 'cp.dateTime',
    descKey: 'cp.dateTimeDesc',
    iconSrc: '/icons/date-time.png',
    targetAppId: 'date-time',
  },
  {
    id: 'display',
    labelKey: 'cp.display',
    descKey: 'cp.displayDesc',
    iconSrc: '/icons/computer-display.png',
    targetAppId: 'display-properties',
  },
  {
    id: 'keyboard',
    labelKey: 'cp.keyboard',
    descKey: 'cp.keyboardDesc',
    iconSrc: '/icons/keyboard.png',
    targetAppId: 'keyboard-properties',
  },
  {
    id: 'mouse',
    labelKey: 'cp.mouse',
    descKey: 'cp.mouseDesc',
    iconSrc: '/icons/mouse.png',
    targetAppId: 'mouse-properties',
  },
  {
    id: 'network',
    labelKey: 'cp.network',
    descKey: 'cp.networkDesc',
    iconSrc: '/icons/network.png',
    targetAppId: 'network-properties',
  },
  {
    id: 'printers',
    labelKey: 'computer.printers',
    descKey: 'cp.printersDesc',
    iconSrc: '/icons/folder-printers.png',
    targetAppId: 'printers',
  },
  {
    id: 'regional-settings',
    labelKey: 'cp.regional',
    descKey: 'cp.regionalDesc',
    iconSrc: '/icons/regional.png',
    targetAppId: 'regional-settings',
  },
  {
    id: 'sounds',
    labelKey: 'cp.sounds',
    descKey: 'cp.soundsDesc',
    iconSrc: '/icons/computer-sounds.png',
    targetAppId: 'sounds-properties',
  },
  {
    id: 'system',
    labelKey: 'cp.system',
    descKey: 'cp.systemDesc',
    iconSrc: '/icons/system.png',
    targetAppId: 'system-properties',
  },
]

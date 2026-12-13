import { useState } from 'react'
import { Win95Listbox } from '../../components/win95-listbox'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { Win95Select, type Win95SelectOption } from '../../components/win95-select'
import type { TranslationKey } from '../../i18n/translations'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type NetworkTab = 'config' | 'id' | 'access'
type LogonMode = 'windows' | 'ms-network'
type AccessMode = 'share' | 'user'

type NetworkSettings = {
  primaryLogon: LogonMode
  computerName: string
  workgroup: string
  description: string
  accessMode: AccessMode
}

const STORAGE_KEY = 'w95.network.v1'

const DEFAULT_NET: NetworkSettings = {
  primaryLogon: 'windows',
  computerName: 'WIN95-PC',
  workgroup: 'WORKGROUP',
  description: 'Windows 95 Desktop',
  accessMode: 'share',
}

function loadNet(): NetworkSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_NET
    const p = JSON.parse(raw) as Partial<NetworkSettings>
    return {
      primaryLogon: p.primaryLogon === 'ms-network' ? 'ms-network' : 'windows',
      computerName: typeof p.computerName === 'string' && p.computerName.trim() ? p.computerName : 'WIN95-PC',
      workgroup: typeof p.workgroup === 'string' && p.workgroup.trim() ? p.workgroup : 'WORKGROUP',
      description: typeof p.description === 'string' ? p.description : 'Windows 95 Desktop',
      accessMode: p.accessMode === 'user' ? 'user' : 'share',
    }
  } catch {
    return DEFAULT_NET
  }
}

function saveNet(next: NetworkSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // ignore
  }
}

const COMPONENTS: readonly {
  id: string
  labelKey: TranslationKey
  descKey: TranslationKey
}[] = [
  { id: 'client', labelKey: 'net.compClient', descKey: 'net.compClientDesc' },
  { id: 'adapter', labelKey: 'net.compAdapter', descKey: 'net.compAdapterDesc' },
  { id: 'tcpip', labelKey: 'net.compTcpip', descKey: 'net.compTcpipDesc' },
  { id: 'sharing', labelKey: 'net.compSharing', descKey: 'net.compSharingDesc' },
]

export function NetworkPropertiesApp({ close }: AppWindowProps) {
  const { t } = useI18n()
  const [tab, setTab] = useState<NetworkTab>('config')
  const [saved, setSaved] = useState<NetworkSettings>(loadNet)
  const [draft, setDraft] = useState<NetworkSettings>(saved)
  const [selectedComp, setSelectedComp] = useState<string>('tcpip')

  const dirty =
    draft.primaryLogon !== saved.primaryLogon ||
    draft.computerName !== saved.computerName ||
    draft.workgroup !== saved.workgroup ||
    draft.description !== saved.description ||
    draft.accessMode !== saved.accessMode

  const activeComp = COMPONENTS.find((c) => c.id === selectedComp) ?? COMPONENTS[0]

  const logonOptions: Win95SelectOption<LogonMode>[] = [
    { value: 'windows', label: t('net.logonWindows') },
    { value: 'ms-network', label: t('net.logonMsNetwork') },
  ]

  const applyChanges = () => {
    saveNet(draft)
    setSaved(draft)
  }

  return (
    <Win95PropertySheet
      tabs={[
        { id: 'config', label: t('net.tabConfig') },
        { id: 'id', label: t('net.tabId') },
        { id: 'access', label: t('net.tabAccess') },
      ]}
      activeTab={tab}
      onTabChange={(next) => setTab(next as NetworkTab)}
      onOk={() => {
        applyChanges()
        close()
      }}
      onCancel={close}
      onApply={applyChanges}
      applyDisabled={!dirty}
    >
      {tab === 'config' ? (
        <div className="w95-net-tab">
          <div className="w95-kb-label">{t('net.installedLabel')}</div>
          <Win95Listbox
            aria-label={t('net.installedLabel')}
            className="w95-net-list"
            value={selectedComp}
            options={COMPONENTS.map((c) => ({
              value: c.id,
              label: (
                <span className="w95-net-row">
                  <img src="/icons/network.png" alt="" width={16} height={16} draggable={false} />
                  <span>{t(c.labelKey)}</span>
                </span>
              ),
            }))}
            onChange={setSelectedComp}
          />

          <div className="w95-kb-slider-block">
            <span className="w95-kb-label">{t('net.primaryLogon')}</span>
            <Win95Select
              aria-label={t('net.primaryLogon')}
              value={draft.primaryLogon}
              options={logonOptions}
              width="100%"
              onChange={(v) => setDraft((d) => ({ ...d, primaryLogon: v }))}
            />
          </div>

          <fieldset className="w95-fieldset">
            <legend>{t('net.descGroup')}</legend>
            <p className="w95-mouse-desc">{t(activeComp.descKey)}</p>
          </fieldset>
        </div>
      ) : tab === 'id' ? (
        <div className="w95-net-tab">
          <p className="w95-mouse-hint">{t('net.idIntro')}</p>
          <div className="w95-net-form">
            <label htmlFor="w95-net-cname">{t('net.computerName')}</label>
            <input
              id="w95-net-cname"
              type="text"
              className="w95-input w95-bevel-in"
              maxLength={15}
              value={draft.computerName}
              onChange={(e) => setDraft((d) => ({ ...d, computerName: e.target.value }))}
            />

            <label htmlFor="w95-net-wg">{t('net.workgroup')}</label>
            <input
              id="w95-net-wg"
              type="text"
              className="w95-input w95-bevel-in"
              maxLength={15}
              value={draft.workgroup}
              onChange={(e) => setDraft((d) => ({ ...d, workgroup: e.target.value }))}
            />

            <label htmlFor="w95-net-desc">{t('net.computerDesc')}</label>
            <input
              id="w95-net-desc"
              type="text"
              className="w95-input w95-bevel-in"
              maxLength={48}
              value={draft.description}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
            />
          </div>
        </div>
      ) : (
        <div className="w95-net-tab">
          <p className="w95-mouse-hint">{t('net.accessIntro')}</p>
          <fieldset className="w95-fieldset">
            <legend>{t('net.tabAccess')}</legend>
            <div className="w95-radio-group">
              <label className="w95-radio">
                <input
                  type="radio"
                  name="w95-net-access"
                  checked={draft.accessMode === 'share'}
                  onChange={() => setDraft((d) => ({ ...d, accessMode: 'share' }))}
                />
                <span>{t('net.accessShare')}</span>
              </label>
              <p className="w95-net-access-note">{t('net.accessShareNote')}</p>

              <label className="w95-radio">
                <input
                  type="radio"
                  name="w95-net-access"
                  checked={draft.accessMode === 'user'}
                  onChange={() => setDraft((d) => ({ ...d, accessMode: 'user' }))}
                />
                <span>{t('net.accessUser')}</span>
              </label>
              <p className="w95-net-access-note">{t('net.accessUserNote')}</p>
            </div>
          </fieldset>
        </div>
      )}
    </Win95PropertySheet>
  )
}

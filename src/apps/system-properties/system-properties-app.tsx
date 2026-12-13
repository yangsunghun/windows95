import { useMemo, useState } from 'react'
import { Win95PropertySheet } from '../../components/win95-property-sheet'
import { useFs } from '../../fs/use-fs'
import { useI18n } from '../../i18n/use-i18n'
import type { AppWindowProps } from '../types'

type SystemTab = 'general' | 'performance'

function Win95MonitorLogo() {
  return (
    <img
      src="/system/sysdm-monitor.png"
      alt=""
      width={118}
      height={113}
      draggable={false}
      className="w95-sys-logo-img"
    />
  )
}

export function SystemPropertiesApp({ close }: AppWindowProps) {
  const { t } = useI18n()
  const { nodes } = useFs()
  const [tab, setTab] = useState<SystemTab>('general')

  const envInfo = useMemo(() => {
    const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 1
    const deviceMemory =
      typeof navigator !== 'undefined' && 'deviceMemory' in navigator
        ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory)
        : null
    const resolution =
      typeof window !== 'undefined'
        ? `${window.screen.width}×${window.screen.height}`
        : '800×600'
    const platform = typeof navigator !== 'undefined' ? navigator.platform || 'Win32' : 'Win32'
    return { cores, deviceMemory, resolution, platform }
  }, [])

  const fsStats = useMemo(() => {
    const allNodes = Object.values(nodes)
    const fileCount = allNodes.filter((n) => n.kind !== 'folder').length
    const totalBytes = allNodes.reduce((sum, n) => sum + (n.kind === 'folder' ? 0 : n.size), 0)
    return { totalNodes: allNodes.length, fileCount, totalBytes }
  }, [nodes])

  return (
    <Win95PropertySheet
      tabs={[
        { id: 'general', label: t('system.tabGeneral') },
        { id: 'performance', label: t('system.tabPerformance') },
      ]}
      activeTab={tab}
      onTabChange={setTab}
      onOk={close}
      onCancel={close}
    >
      {tab === 'general' ? (
        <div className="w95-sys-general">
          <div className="w95-sys-logo-col">
            <Win95MonitorLogo />
          </div>

          <div className="w95-sys-info-col">
            <div className="w95-sys-block">
              <div className="w95-sys-heading">{t('system.systemHeading')}</div>
              <div className="w95-sys-line">Microsoft Windows 95</div>
              <div className="w95-sys-line">4.00.950 B (React Edition)</div>
            </div>

            <div className="w95-sys-block">
              <div className="w95-sys-heading">{t('system.registeredHeading')}</div>
              <div className="w95-sys-line">Windows 95 User</div>
              <div className="w95-sys-line">{envInfo.platform}</div>
              <div className="w95-sys-line">20595-OEM-0019950-95000</div>
            </div>

            <div className="w95-sys-block">
              <div className="w95-sys-heading">{t('system.computerHeading')}</div>
              <div className="w95-sys-line">GenuineIntel Pentium(r)</div>
              <div className="w95-sys-line">
                {t('system.coresInfo', { cores: envInfo.cores })}
              </div>
              <div className="w95-sys-line">
                {envInfo.deviceMemory
                  ? `64.0 MB RAM (Host ${envInfo.deviceMemory} GB)`
                  : '64.0 MB RAM'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="w95-sys-perf">
          <fieldset className="w95-fieldset">
            <legend>{t('system.perfStatusGroup')}</legend>
            <div className="w95-sys-perf-grid">
              <span className="w95-sys-perf-label">{t('system.perfMemory')}</span>
              <span>64.0 MB RAM</span>

              <span className="w95-sys-perf-label">{t('system.perfResources')}</span>
              <span>{t('system.perfResourcesVal')}</span>

              <span className="w95-sys-perf-label">{t('system.perfFileSystem')}</span>
              <span>
                {t('system.perfFileSystemVal', {
                  files: fsStats.fileCount,
                  bytes: fsStats.totalBytes,
                })}
              </span>

              <span className="w95-sys-perf-label">{t('system.perfVirtualMem')}</span>
              <span>32-bit</span>

              <span className="w95-sys-perf-label">{t('system.perfDisplay')}</span>
              <span>{`True Color (32-bit), ${envInfo.resolution}`}</span>
            </div>
            <p className="w95-sys-perf-note">{t('system.perfOptimalNote')}</p>
          </fieldset>
        </div>
      )}
    </Win95PropertySheet>
  )
}

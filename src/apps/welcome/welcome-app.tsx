import { Win95Button } from '../../components/win95-button'
import type { AppWindowProps } from '../types'

export function WelcomeApp({ close }: AppWindowProps) {
  return (
    <div className="w95-welcome">
      <div className="w95-welcome__main">
        <p className="w95-welcome__heading">
          Welcome to <strong>Windows 95</strong>
        </p>
        <div className="w95-welcome__tip w95-bevel-in">
          <p className="w95-welcome__tip-title">Did you know...</p>
          <p style={{ margin: '0 0 8px' }}>
            바탕화면 아이콘을 더블 클릭하거나 <strong>Start</strong> 메뉴에서 프로그램을 실행할
            수 있습니다. 창은 제목 표시줄을 끌어 옮기고, 더블 클릭으로 최대화할 수 있습니다.
          </p>
          <p style={{ margin: 0 }}>
            스타일은{' '}
            <a href="https://react95.github.io/React95/" target="_blank" rel="noreferrer">
              React95
            </a>
            와 <code>D:\mydev\pub\windows95</code>를 참고해 구현했습니다.
          </p>
        </div>
      </div>
      <div className="w95-divider" />
      <div className="w95-welcome__actions">
        <Win95Button className="w95-btn--default" onClick={close}>
          Close
        </Win95Button>
      </div>
    </div>
  )
}

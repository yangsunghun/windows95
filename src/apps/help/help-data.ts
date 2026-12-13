import type { AppLaunchParams } from '../types'

export type HelpAction = {
  labelKo: string
  labelEn: string
  appId: string
  params?: AppLaunchParams
}

export type HelpTopic = {
  id: string
  bookId: string
  titleKo: string
  titleEn: string
  keywordsKo: readonly string[]
  keywordsEn: readonly string[]
  summaryKo: string
  summaryEn: string
  stepsKo: readonly string[]
  stepsEn: readonly string[]
  tipKo?: string
  tipEn?: string
  glossaryIds?: readonly string[]
  relatedIds?: readonly string[]
  action?: HelpAction
}

export type HelpBook = {
  id: string
  titleKo: string
  titleEn: string
}

export type HelpGlossaryItem = {
  id: string
  termKo: string
  termEn: string
  defKo: string
  defEn: string
}

export const HELP_BOOKS: readonly HelpBook[] = [
  { id: 'getting-started', titleKo: 'Windows 95 시작하기', titleEn: 'Getting Started with Windows 95' },
  { id: 'files-folders', titleKo: '파일 및 폴더 작업', titleEn: 'Working with Files and Folders' },
  { id: 'customize', titleKo: '제어판으로 환경 설정하기', titleEn: 'Customizing Windows with Control Panel' },
  { id: 'internet-dos', titleKo: '인터넷 · MS-DOS · PC통신', titleEn: 'Internet, MS-DOS & Korean BBS' },
  { id: 'apps-games', titleKo: '보조프로그램 및 게임', titleEn: 'Accessories and Games' },
]

export const HELP_GLOSSARY: Record<string, HelpGlossaryItem> = {
  taskbar: {
    id: 'taskbar',
    termKo: '작업 표시줄',
    termEn: 'Taskbar',
    defKo: '화면 맨 아래에 있는 회색 막대입니다. [시작] 단추, 열려 있는 창 버튼, 볼륨 아이콘 및 시계가 표시됩니다.',
    defEn: 'The gray bar along the bottom of the screen containing the Start button, open window buttons, volume control, and clock.',
  },
  vfs: {
    id: 'vfs',
    termKo: '가상 파일 시스템 (C:\\)',
    termEn: 'Virtual File System (C:\\)',
    defKo: '브라우저 localStorage(w95.fs.v1)에 저장되는 Windows 95 드라이브 구조입니다. C:\\My Documents, C:\\Windows, C:\\Desktop 및 휴지통을 지원합니다.',
    defEn: 'A persistent Windows 95 C:\\ drive stored in localStorage (w95.fs.v1), supporting My Documents, Windows, Desktop, and the Recycle Bin.',
  },
  chord: {
    id: 'chord',
    termKo: '양클릭 / 코드(Chord)',
    termEn: 'Chording',
    defKo: '지뢰 찾기에서 열린 숫자 칸 주변에 숫자만큼 깃발을 꽂은 뒤, 숫자 칸을 양클릭(또는 좌클릭 홀드)하면 나머지 주변 칸이 한 번에 열립니다.',
    defEn: 'In Minesweeper, once the matching number of flags are placed around an open number, clicking it with both buttons (or holding left-click) opens all remaining neighbors.',
  },
  zmodem: {
    id: 'zmodem',
    termKo: 'ZMODEM',
    termEn: 'ZMODEM',
    defKo: '90년대 PC통신 자료실(PDS)에서 널리 쓰이던 고속 파일 전송 프로토콜입니다. 전송 중 끊겨도 이어받기를 지원했습니다.',
    defEn: 'A fast 1990s BBS file transfer protocol supporting automatic resume if a dial-up line dropped.',
  },
  soundScheme: {
    id: 'soundScheme',
    termKo: '사운드 구성표',
    termEn: 'Sound Scheme',
    defKo: 'Windows 시작·종료·경고음 등 시스템 이벤트별로 재생되는 .wav 소리 묶음입니다. Windows 기본값 외에 Utopia, Musica, Robotz, Jungle을 선택할 수 있습니다.',
    defEn: 'A themed set of .wav sounds assigned to Windows events (Startup, Exit, Beep, etc.), including Windows Default, Utopia, Musica, Robotz, and Jungle.',
  },
}

export const HELP_TOPICS: readonly HelpTopic[] = [
  // 1. Getting Started
  {
    id: 'tour',
    bookId: 'getting-started',
    titleKo: 'Windows 95 둘러보기 · 바탕화면과 시작 단추',
    titleEn: 'Touring Windows 95: Desktop and Start Button',
    keywordsKo: ['시작', '바탕화면', '작업 표시줄', '창', '둘러보기'],
    keywordsEn: ['start', 'desktop', 'taskbar', 'windows', 'tour'],
    summaryKo: 'Windows 95에서는 화면 왼쪽 아래의 [시작] 단추 하나로 프로그램 실행, 최근 문서, 제어판 설정, 찾기 및 시스템 종료를 모두 수행할 수 있습니다.',
    summaryEn: 'In Windows 95, the Start button at the bottom-left gives you instant access to programs, documents, Control Panel settings, Find, and Shut Down.',
    stepsKo: [
      '바탕화면 아이콘을 두 번 클릭하여 내 컴퓨터, 휴지통, 메모장, Internet Explorer 등을 실행합니다.',
      '창의 제목 표시줄을 끌어 위치를 옮기고, 우측 하단 크기 조절 손잡이나 테두리를 끌어 창 크기를 조절합니다.',
      '바탕화면의 빈 곳을 클릭하면 활성 창의 포커스가 해제되며, 마우스로 드래그해 여러 아이콘을 한꺼번에 선택할 수 있습니다.',
      '바탕화면에서 마우스 오른쪽 단추를 눌러 아이콘 정렬, 새 폴더/텍스트 문서 만들기, 디스플레이 등록 정보를 바로 열 수 있습니다.',
    ],
    stepsEn: [
      'Double-click desktop icons to open My Computer, Recycle Bin, Notepad, or Internet Explorer.',
      'Drag a window title bar to move it, or drag its borders and bottom-right resize grip to resize it.',
      'Click empty desktop space to unfocus the active window, or drag a selection marquee across icons.',
      'Right-click the desktop to arrange icons, create new folders or text files, or open Display Properties.',
    ],
    tipKo: '작업 표시줄 오른쪽의 시계를 두 번 클릭하면 날짜 및 시간 등록 정보가, 스피커 아이콘을 클릭하면 볼륨 조절 팝업이 열립니다.',
    tipEn: 'Double-click the taskbar clock to open Date/Time Properties, or click the speaker icon for the volume slider.',
    glossaryIds: ['taskbar'],
    relatedIds: ['shortcuts', 'shutdown'],
    action: { labelKo: '시작 안내(Welcome) 열기', labelEn: 'Open Welcome Screen', appId: 'welcome' },
  },
  {
    id: 'shortcuts',
    bookId: 'getting-started',
    titleKo: '키보드 단축키 모음',
    titleEn: 'Keyboard Shortcuts',
    keywordsKo: ['단축키', '키보드', 'Alt+Tab', 'Alt+F4', 'Ctrl+Esc', 'F2', 'Delete'],
    keywordsEn: ['shortcuts', 'keyboard', 'alt+tab', 'alt+f4', 'ctrl+esc', 'f2', 'delete'],
    summaryKo: '마우스 없이도 주요 Windows 95 작업을 빠르게 제어할 수 있는 전역 단축키를 지원합니다.',
    summaryEn: 'Use these built-in Windows 95 keyboard shortcuts to switch windows, open menus, and manage files quickly.',
    stepsKo: [
      'Ctrl + Esc : 시작 메뉴 열기 / 닫기',
      'Alt + Tab (또는 Alt + Q) : 열려 있는 창 전환기 표시 및 순환 전환',
      'Alt + F4 (또는 Alt + W) : 현재 활성 창 닫기',
      'F2 : 바탕화면에서 선택한 파일 또는 폴더 이름 바꾸기',
      'Delete : 선택한 파일/폴더를 휴지통으로 이동',
      'Ctrl + S : 메모장, 워드패드, 그림판에서 현재 문서 바로 저장',
    ],
    stepsEn: [
      'Ctrl + Esc : Open or close the Start Menu',
      'Alt + Tab (or Alt + Q) : Open the Window Switcher and cycle open windows',
      'Alt + F4 (or Alt + W) : Close the active window',
      'F2 : Rename the selected file or folder on the Desktop',
      'Delete : Move the selected file or folder to the Recycle Bin',
      'Ctrl + S : Save the current file in Notepad, WordPad, or Paint',
    ],
    tipKo: '브라우저가 Alt+Tab이나 Alt+F4를 가로채는 환경에서는 보조 단축키 Alt+Q(창 전환)와 Alt+W(창 닫기)를 사용할 수 있습니다.',
    tipEn: 'If your web browser intercepts Alt+Tab or Alt+F4, use Alt+Q (switch) and Alt+W (close) as alternatives.',
    relatedIds: ['tour', 'files-explorer'],
  },
  {
    id: 'shutdown',
    bookId: 'getting-started',
    titleKo: '시스템 종료, 다시 시작 및 MS-DOS 모드',
    titleEn: 'Shutting Down, Restarting & MS-DOS Mode',
    keywordsKo: ['종료', '다시 시작', '재부팅', '부팅', 'MS-DOS 모드', '전원'],
    keywordsEn: ['shut down', 'restart', 'reboot', 'boot', 'ms-dos mode', 'power'],
    summaryKo: '시작 → 시스템 종료 메뉴에서 컴퓨터 종료, 재시작, 또는 전체화면 MS-DOS 모드로 전환할 수 있습니다.',
    summaryEn: 'Use Start → Shut Down to turn off the computer, restart with the Windows 95 boot screen, or reboot into fullscreen MS-DOS mode.',
    stepsKo: [
      '[시작] → [시스템 종료(U)...]를 선택합니다.',
      '시스템 종료(S) : 모든 창을 닫고 종료음을 재생한 뒤 전원 끄기 화면으로 이동합니다.',
      '시스템 다시 시작(R) : 열린 창을 초기화하고 Windows 95 구름 부팅 화면과 시작음으로 새로 부팅합니다.',
      'MS-DOS 모드로 다시 시작(M) : 전체화면 HBIOS 도스 화면으로 진입합니다. 다시 돌아오려면 "win" 또는 "exit"를 입력합니다.',
    ],
    stepsEn: [
      'Click Start → Shut Down...',
      'Shut down the computer: closes all open windows, plays the exit sound, and shows the safe-to-power-off screen.',
      'Restart the computer: resets open windows and replays the Windows 95 clouds boot screen and startup sound.',
      'Restart in MS-DOS mode: enters fullscreen DOS. Type "win" or "exit" to boot back into Windows 95.',
    ],
    relatedIds: ['msdos-guide', 'pccomm-guide'],
  },

  // 2. Files & Folders
  {
    id: 'files-explorer',
    bookId: 'files-folders',
    titleKo: '내 컴퓨터와 가상 파일 시스템(C:\\) 탐색',
    titleEn: 'Browsing My Computer and C:\\ Drive',
    keywordsKo: ['내 컴퓨터', '탐색기', '폴더', '파일', '드라이브', 'C:', '드래그'],
    keywordsEn: ['my computer', 'explorer', 'folder', 'file', 'drive', 'drag'],
    summaryKo: '내 컴퓨터에서 C:\\ 드라이브와 하위 폴더(Windows, My Documents, Desktop)를 탐색하고 파일을 드래그하여 이동할 수 있습니다.',
    summaryEn: 'Explore drive C:\\ (Windows, My Documents, Desktop) in My Computer and drag files between folders, the Desktop, and the Recycle Bin.',
    stepsKo: [
      '바탕화면의 [내 컴퓨터]를 두 번 클릭하고 [로컬 디스크 (C:)]를 엽니다.',
      '보기 메뉴에서 큰 아이콘, 작은 아이콘, 자세히 보기와 아이콘 자동 정렬을 전환할 수 있습니다.',
      '파일이나 폴더를 다른 폴더 창, 바탕화면, 또는 휴지통 아이콘 위로 끌어다 놓으면 즉시 이동됩니다.',
      '텍스트(.txt)는 메모장, 문서(.html/.rtf)는 워드패드, 그림(.png)은 그림판으로 자동 연결되어 열립니다.',
    ],
    stepsEn: [
      'Double-click My Computer on the Desktop, then open Drive (C:).',
      'Use the View menu to switch between Large Icons, Small Icons, Details, and Auto Arrange.',
      'Drag and drop files onto other folders, the Desktop, or the Recycle Bin to move or delete them.',
      'Double-clicking .txt opens Notepad, .html/.rtf opens WordPad, and .png opens Paint.',
    ],
    glossaryIds: ['vfs'],
    relatedIds: ['files-save', 'recycle-bin', 'find-files'],
    action: { labelKo: '내 컴퓨터 열기', labelEn: 'Open My Computer', appId: 'computer' },
  },
  {
    id: 'files-save',
    bookId: 'files-folders',
    titleKo: '파일 열기 및 저장 (메모장 · 워드패드 · 그림판)',
    titleEn: 'Opening and Saving Files (Notepad, WordPad, Paint)',
    keywordsKo: ['저장', '열기', '다른 이름으로 저장', '메모장', '워드패드', '그림판'],
    keywordsEn: ['save', 'open', 'save as', 'notepad', 'wordpad', 'paint'],
    summaryKo: '작성한 문서나 그림은 공용 Windows 95 파일 대화상자를 통해 C:\\ 드라이브에 영구 저장되며, 새로고침 후에도 유지됩니다.',
    summaryEn: 'Documents and drawings saved via the Windows 95 Save As dialog persist in your virtual C:\\ drive across browser reloads.',
    stepsKo: [
      '메모장, 워드패드 또는 그림판에서 [파일] → [저장(Ctrl+S)] 또는 [다른 이름으로 저장]을 클릭합니다.',
      '폴더(기본값: C:\\My Documents)와 파일 이름을 지정한 뒤 [저장]을 누릅니다.',
      '저장된 파일은 내 컴퓨터나 바탕화면에서 두 번 클릭해 언제든 다시 열어 수정할 수 있습니다.',
      '필요하면 [파일] → [PC로 다운로드]를 통해 실제 컴퓨터로 내보낼 수도 있습니다.',
    ],
    stepsEn: [
      'In Notepad, WordPad, or Paint, choose File → Save (Ctrl+S) or Save As.',
      'Pick a destination folder (default C:\\My Documents), enter a file name, and click Save.',
      'Re-open saved files anytime by double-clicking them in My Computer or on the Desktop.',
      'You can also export files to your real PC from the File menu.',
    ],
    glossaryIds: ['vfs'],
    relatedIds: ['files-explorer', 'accessories'],
    action: { labelKo: '메모장 열기', labelEn: 'Open Notepad', appId: 'notepad' },
  },
  {
    id: 'recycle-bin',
    bookId: 'files-folders',
    titleKo: '휴지통에서 삭제된 파일 복원 및 비우기',
    titleEn: 'Restoring and Emptying the Recycle Bin',
    keywordsKo: ['휴지통', '삭제', '복원', '비우기'],
    keywordsEn: ['recycle bin', 'trash', 'delete', 'restore', 'empty'],
    summaryKo: '삭제한 파일과 폴더는 즉시 사라지지 않고 휴지통에 보관됩니다. 휴지통에 항목이 들어 있으면 바탕화면 아이콘이 가득 찬 모양으로 바뀝니다.',
    summaryEn: 'Deleted items are stored in the Recycle Bin so you can restore them later. The desktop icon dynamically changes between empty and full.',
    stepsKo: [
      '바탕화면의 [휴지통] 아이콘을 두 번 클릭해 삭제된 항목 목록을 확인합니다.',
      '항목을 선택한 뒤 [파일] → [복원]을 누르면 원래 있던 폴더로 되돌아갑니다.',
      '모든 항목을 영구 삭제하려면 [파일] → [휴지통 비우기]를 선택합니다.',
    ],
    stepsEn: [
      'Double-click the Recycle Bin on the Desktop to view deleted items.',
      'Select an item and choose File → Restore to return it to its original folder.',
      'Choose File → Empty Recycle Bin to permanently remove all trashed items.',
    ],
    relatedIds: ['files-explorer'],
    action: { labelKo: '휴지통 열기', labelEn: 'Open Recycle Bin', appId: 'recycle' },
  },
  {
    id: 'find-files',
    bookId: 'files-folders',
    titleKo: '파일 및 프로그램 찾기',
    titleEn: 'Finding Files and Programs',
    keywordsKo: ['찾기', '검색', '실행'],
    keywordsEn: ['find', 'search', 'run'],
    summaryKo: '시작 → 찾기 메뉴로 가상 파일 시스템의 파일명·내용과 설치된 프로그램을 한 번에 검색할 수 있습니다.',
    summaryEn: 'Use Start → Find to search file names, document contents, and installed applications across Windows 95.',
    stepsKo: [
      '[시작] → [찾기] → [파일 또는 폴더]를 클릭합니다.',
      '찾을 이름(예: Readme, .txt, 메모장)을 입력하고 [지금 찾기]를 누릅니다.',
      '검색 결과 목록에서 원하는 항목을 두 번 클릭해 바로 실행합니다.',
    ],
    stepsEn: [
      'Click Start → Find → Files or Folders.',
      'Enter a file name or keyword (e.g. Readme, .txt, Notepad) and click Find Now.',
      'Double-click any matching result to open it directly.',
    ],
    relatedIds: ['files-explorer'],
    action: { labelKo: '찾기 열기', labelEn: 'Open Find', appId: 'find' },
  },

  // 3. Control Panel
  {
    id: 'display-props',
    bookId: 'customize',
    titleKo: '디스플레이: 배경 무늬, 화면 보호기, 화면 배색',
    titleEn: 'Display: Wallpapers, Screensavers & Color Schemes',
    keywordsKo: ['디스플레이', '배경', '바탕화면', '화면 보호기', '테마', '배색', 'CRT'],
    keywordsEn: ['display', 'wallpaper', 'background', 'screensaver', 'theme', 'color scheme'],
    summaryKo: '정품 Windows 95 배경 비트맵(Clouds, Forest, Bubbles 등), 3종 Canvas 화면 보호기, 5종 화면 배색 테마를 CRT 모니터 미리보기와 함께 설정할 수 있습니다.',
    summaryEn: 'Customize authentic Windows 95 BMP wallpapers, 3 Canvas screensavers, and 5 color schemes with a live CRT monitor preview.',
    stepsKo: [
      '바탕화면 우클릭 → [등록 정보] 또는 [제어판] → [디스플레이]를 엽니다.',
      '[배경] 탭에서 정품 .bmp 배경 화면과 바둑판식 배열 / 가운데 모드를 선택합니다.',
      '[화면 보호기] 탭에서 별빛 여행, 날아다니는 창, 미스터리 선 중 선택하고 대기 시간과 미리 보기를 테스트합니다.',
      '[화면 배색] 탭에서 Windows 표준, 사막, 황혼, 비 오는 날, 고대비 흑백 테마를 적용합니다.',
    ],
    stepsEn: [
      'Right-click the Desktop → Properties, or open Control Panel → Display.',
      'On the Background tab, choose classic .bmp wallpapers in Tile or Center mode.',
      'On the Screen Saver tab, pick Starfield, Flying Windows, or Mystify and test Preview.',
      'On the Appearance tab, switch between Windows Standard, Desert, Dusk, Rainy Day, and High Contrast Black.',
    ],
    relatedIds: ['sounds-props', 'mouse-props'],
    action: { labelKo: '디스플레이 등록 정보 열기', labelEn: 'Open Display Properties', appId: 'display-properties' },
  },
  {
    id: 'sounds-props',
    bookId: 'customize',
    titleKo: '사운드 구성표(Utopia · Musica · Robotz · Jungle) 설정',
    titleEn: 'Sound Schemes (Utopia, Musica, Robotz, Jungle)',
    keywordsKo: ['소리', '사운드', '구성표', 'Utopia', 'Musica', 'Robotz', 'Jungle', '볼륨', '음소거'],
    keywordsEn: ['sound', 'audio', 'scheme', 'utopia', 'musica', 'robotz', 'jungle', 'volume', 'mute'],
    summaryKo: 'Windows 95 정품 WAV 사운드와 4가지 클래식 사운드 구성표를 이벤트별로 미리 듣고 적용할 수 있습니다.',
    summaryEn: 'Preview and apply authentic Windows 95 WAV audio clips and 4 classic sound schemes for system events.',
    stepsKo: [
      '[제어판] → [사운드]를 엽니다.',
      '하단 [구성표] 드롭다운에서 Windows 기본값, 소리 없음, Utopia, Musica, Robotz, Jungle 중 하나를 선택합니다.',
      '이벤트 목록의 항목을 두 번 클릭하거나 [▶] 버튼을 눌러 실제 정품 .wav 소리를 미리 듣습니다.',
      '[적용] 또는 [확인]을 누르면 이후 시스템 알림·종료·부팅 시 선택한 구성표가 재생됩니다.',
    ],
    stepsEn: [
      'Open Control Panel → Sounds.',
      'Select Windows Default, No Sounds, Utopia, Musica, Robotz, or Jungle under Schemes.',
      'Double-click any event or click the Play button to preview the authentic .wav sound.',
      'Click Apply or OK to save your chosen scheme.',
    ],
    glossaryIds: ['soundScheme'],
    relatedIds: ['display-props', 'mouse-props'],
    action: { labelKo: '사운드 등록 정보 열기', labelEn: 'Open Sounds Properties', appId: 'sounds-properties' },
  },
  {
    id: 'mouse-props',
    bookId: 'customize',
    titleKo: '마우스 단추 구성 및 포인터 구성표',
    titleEn: 'Mouse Buttons and Pointer Schemes',
    keywordsKo: ['마우스', '커서', '포인터', '모래시계', '더블클릭'],
    keywordsEn: ['mouse', 'cursor', 'pointer', 'hourglass', 'double-click'],
    summaryKo: '오른손/왼손잡이 단추 구성, 잭인더박스 두 번 클릭 테스트, Windows 표준 / 반전 / 대형 / 3D 모래시계 포인터 구성표를 변경할 수 있습니다.',
    summaryEn: 'Configure right/left-handed buttons, test double-click speed with the Jack-in-the-Box, and switch authentic Windows 95 pointer schemes.',
    stepsKo: [
      '[제어판] → [마우스]를 엽니다.',
      '[단추] 탭에서 오른손/왼손 구성과 두 번 클릭 속도를 조절하고 테스트 상자를 두 번 클릭해 확인합니다.',
      '[포인터] 탭에서 Windows 표준, 반전, 대형, Windows 3D 등 클래식 커서 구성표를 선택해 적용합니다.',
    ],
    stepsEn: [
      'Open Control Panel → Mouse.',
      'On the Buttons tab, adjust handedness and double-click speed using the animated Jack-in-the-Box.',
      'On the Pointers tab, choose between Windows Standard, Inverted, Extra Large, and 3D schemes.',
    ],
    relatedIds: ['display-props', 'regional-props'],
    action: { labelKo: '마우스 등록 정보 열기', labelEn: 'Open Mouse Properties', appId: 'mouse-properties' },
  },
  {
    id: 'regional-props',
    bookId: 'customize',
    titleKo: '국가별 설정(언어 전환) 및 날짜/시간',
    titleEn: 'Regional Settings (Language) & Date/Time',
    keywordsKo: ['언어', '한국어', '영어', '국가별 설정', '날짜', '시간', '시계'],
    keywordsEn: ['language', 'korean', 'english', 'regional', 'date', 'time', 'clock'],
    summaryKo: 'Windows 95 전체 인터페이스를 한국어(굴림 12px)와 English(MS Sans Serif) 사이에서 실시간으로 전환할 수 있습니다.',
    summaryEn: 'Switch the entire Windows 95 UI between Korean and English instantly, and view the live calendar & analog clock.',
    stepsKo: [
      '[시작] → [설정] → [제어판] → [국가별 설정]을 엽니다.',
      '한국어 또는 English (United States)를 선택하고 [확인]을 누르면 모든 메뉴와 창이 즉시 전환됩니다.',
      '작업 표시줄 시계를 두 번 클릭하거나 [제어판] → [날짜/시간]에서 달력과 아날로그 시계를 확인할 수 있습니다.',
    ],
    stepsEn: [
      'Open Start → Settings → Control Panel → Regional Settings.',
      'Pick Korean or English (United States) and click OK to switch all menus and windows immediately.',
      'Double-click the taskbar clock or open Date/Time in Control Panel for the calendar and analog clock.',
    ],
    relatedIds: ['display-props', 'sounds-props'],
    action: { labelKo: '국가별 설정 열기', labelEn: 'Open Regional Settings', appId: 'regional-settings' },
  },

  // 4. Internet, MS-DOS & PC통신
  {
    id: 'ie-guide',
    bookId: 'internet-dos',
    titleKo: 'Internet Explorer 4.01 (1997 레트로 웹 서핑)',
    titleEn: 'Internet Explorer 4.01 (1997 Retro Web)',
    keywordsKo: ['인터넷', '익스플로러', '웹', '브라우저', 'KORNET', 'Yahoo', 'GeoCities', '방명록'],
    keywordsEn: ['internet', 'explorer', 'ie', 'web', 'browser', 'kornet', 'yahoo', 'geocities', 'guestbook'],
    summaryKo: '1997년 시점의 오프라인 레트로 웹 포털(Microsoft Internet Start, Yahoo! 97, KORNET 97, GeoCities, DOWNLOAD.COM, CNN 97)을 탐색할 수 있습니다.',
    summaryEn: 'Browse built-in 1997 retro web pages including Microsoft Internet Start, Yahoo! 97, KORNET 97, GeoCities, DOWNLOAD.COM, and CNN 97.',
    stepsKo: [
      '바탕화면의 [Internet Explorer] 아이콘을 두 번 클릭합니다.',
      '주소 표시줄에 URL을 입력하거나 도구 모음의 뒤로/앞으로/검색/즐겨찾기/방문 기록을 사용합니다.',
      'DOWNLOAD.COM 페이지에서 1997년 안내 문서를 C:\\My Documents에 직접 다운로드할 수 있습니다.',
      'Retro Guestbook에 남긴 방명록과 추가한 즐겨찾기는 로컬에 저장되어 유지됩니다.',
    ],
    stepsEn: [
      'Double-click Internet Explorer on the Desktop.',
      'Navigate using the Address Bar, Back/Forward history, Search, Favorites, or Links.',
      'Download 1997 guides from DOWNLOAD.COM straight into C:\\My Documents.',
      'Guestbook signatures and custom Favorites are saved persistently in localStorage.',
    ],
    relatedIds: ['pccomm-guide', 'msdos-guide'],
    action: { labelKo: 'Internet Explorer 열기', labelEn: 'Open Internet Explorer', appId: 'internet-explorer' },
  },
  {
    id: 'msdos-guide',
    bookId: 'internet-dos',
    titleKo: 'MS-DOS 프롬프트 명령어 안내',
    titleEn: 'Using MS-DOS Prompt Commands',
    keywordsKo: ['도스', 'MS-DOS', '명령어', 'DIR', 'CD', 'TREE', 'COLOR', 'HBIOS'],
    keywordsEn: ['dos', 'ms-dos', 'command', 'dir', 'cd', 'tree', 'color', 'prompt'],
    summaryKo: '가상 파일 시스템(C:\\)과 100% 연동되는 MS-DOS 프롬프트입니다. 정통 16px HBIOS 비트맵 폰트로 깔끔하게 표시됩니다.',
    summaryEn: 'A full MS-DOS Prompt connected to the virtual C:\\ drive, rendered in crisp 16px HBIOS bitmap typography.',
    stepsKo: [
      '파일/폴더 명령어: DIR, CD, MD(MKDIR), RD(RMDIR), TYPE, DEL, REN, COPY, TREE',
      '유틸리티: CLS, VER, DATE, TIME, ECHO 내용 > 파일.txt, COLOR 0A, HELP, EXIT',
      'Windows 앱 실행: NOTEPAD, WORDPAD, MSPAINT, CALC, WINMINE, SOL, IEXPLORE, EXPLORER, CONTROL',
      '↑ / ↓ 키로 이전 명령어 히스토리를 불러오고, Tab 키로 명령어와 파일 이름을 자동 완성할 수 있습니다.',
    ],
    stepsEn: [
      'File & folder commands: DIR, CD, MD/MKDIR, RD/RMDIR, TYPE, DEL, REN, COPY, TREE',
      'Utilities: CLS, VER, DATE, TIME, ECHO text > file.txt, COLOR 0A, HELP, EXIT',
      'Launch apps: NOTEPAD, WORDPAD, MSPAINT, CALC, WINMINE, SOL, IEXPLORE, EXPLORER, CONTROL',
      'Use Up/Down arrows for command history and Tab for command or filename autocompletion.',
    ],
    glossaryIds: ['vfs'],
    relatedIds: ['pccomm-guide', 'shutdown'],
    action: { labelKo: 'MS-DOS 프롬프트 열기', labelEn: 'Open MS-DOS Prompt', appId: 'msdos' },
  },
  {
    id: 'pccomm-guide',
    bookId: 'internet-dos',
    titleKo: 'MS-DOS에서 한국 PC통신(하이텔·천리안·나우누리) 접속하기',
    titleEn: 'Connecting to Korean PC통신 (HiTEL / Chollian / Nownuri) in DOS',
    keywordsKo: ['PC통신 (하이텔·천리안·나우누리)', '하이텔', '천리안', '나우누리', '이야기 7.3', '모뎀', 'ZMODEM'],
    keywordsEn: ['Korean BBS (HiTEL / Chollian / Nownuri)', 'HiTEL', 'Chollian', 'Nownuri', 'Iyagi 7.3', 'modem', 'ZMODEM'],
    summaryKo: 'MS-DOS 프롬프트(또는 MS-DOS 전체화면 모드)에서 명령어를 입력하면 도스용 이야기 7.3 파란 화면으로 하이텔·천리안·나우누리에 접속할 수 있습니다.',
    summaryEn: 'Launch the classic Korean blue-screen BBS terminal (Iyagi 7.3) straight from MS-DOS Prompt or fullscreen MS-DOS mode.',
    stepsKo: [
      'MS-DOS 프롬프트에서 hitel (또는 01410, iyagi, bbs)을 입력하면 하이텔로, chollian (01420)은 천리안으로, nownuri (01440)는 나우누리로 접속합니다.',
      '33.6K 모뎀 교신음이 재생되며, [건너뛰기(Skip)]로 바로 로그인 화면으로 넘어갈 수 있습니다.',
      '초기화면에서 1~6 번호 입력 또는 마우스 클릭으로 공지사항, 자유게시판(글쓰기 W), 유머/이야기, 공개자료실(PDS), 동호회 채팅방, 방명록을 이용합니다.',
      '공개자료실(4번)에서 파일을 받으면 ZMODEM 전송 후 C:\\My Documents에 실제 파일이 저장됩니다. X를 입력하면 DOS로 돌아옵니다.',
    ],
    stepsEn: [
      'In MS-DOS Prompt, type hitel (or 01410, iyagi, bbs), chollian (01420), or nownuri (01440) to dial in.',
      'Listen to the 33.6K modem handshake or click Skip to jump straight to the login screen.',
      'Navigate boards 1-6 by clicking or typing commands (T: Top, P: Prev, W: Write, X: Exit to DOS).',
      'Files downloaded from PDS (menu 4) via ZMODEM are saved directly to C:\\My Documents.',
    ],
    glossaryIds: ['zmodem', 'vfs'],
    relatedIds: ['msdos-guide', 'ie-guide'],
    action: {
      labelKo: 'MS-DOS에서 하이텔(01410) 바로 접속',
      labelEn: 'Dial HiTEL (01410) in MS-DOS',
      appId: 'msdos',
      params: { pcCommService: 'hitel' },
    },
  },

  // 5. Accessories & Games
  {
    id: 'accessories',
    bookId: 'apps-games',
    titleKo: '보조프로그램 (메모장 · 워드패드 · 그림판 · 계산기)',
    titleEn: 'Accessories (Notepad, WordPad, Paint, Calculator)',
    keywordsKo: ['보조프로그램', '메모장', '워드패드', '그림판', '계산기'],
    keywordsEn: ['accessories', 'notepad', 'wordpad', 'paint', 'calculator'],
    summaryKo: '시작 → 프로그램 → 보조프로그램에서 문서 편집, 그림 그리기, 사칙연산 계산기를 사용할 수 있습니다.',
    summaryEn: 'Access Notepad, WordPad, Paint, and Calculator from Start → Programs → Accessories.',
    stepsKo: [
      '메모장 : 가벼운 텍스트 편집기 (찾기/바꾸기, 시간/날짜 F5, 자동 줄 바꿈, C:\\ 저장/열기)',
      '워드패드 : 글꼴·크기·굵게/기울임/밑줄·정렬·글머리 기호·색상을 지원하는 서식 편집기',
      '그림판 : 연필, 붓, 에어브러시, 채우기, 스포이드, 직선/사각형/타원, 선택 및 실행 취소(Ctrl+Z) 지원',
      '계산기 : 표준 사칙연산, 메모리(MC/MR/MS/M+), 백분율·제곱근 및 키보드 숫자패드 입력 지원',
    ],
    stepsEn: [
      'Notepad: plain-text editor with Find/Replace, Word Wrap, F5 Time/Date, and C:\\ save/open.',
      'WordPad: rich-text editor with fonts, bold/italic/underline, alignment, bullets, and colors.',
      'Paint: pixel-art canvas with Pencil, Brush, Airbrush, Fill, Eyedropper, Shapes, Undo (Ctrl+Z), and PNG saving.',
      'Calculator: arithmetic, memory keys (MC/MR/MS/M+), sqrt/percent, and full keyboard input.',
    ],
    relatedIds: ['files-save', 'minesweeper-guide', 'solitaire-guide'],
    action: { labelKo: '그림판 열기', labelEn: 'Open Paint', appId: 'paint' },
  },
  {
    id: 'minesweeper-guide',
    bookId: 'apps-games',
    titleKo: '지뢰 찾기 (최고 기록 · 사용자 지정 · Chord 조작)',
    titleEn: 'Minesweeper (Best Times, Custom Grid & Chording)',
    keywordsKo: ['지뢰 찾기', '지뢰찾기', '게임', 'Chord', '최고 기록', '사용자 지정'],
    keywordsEn: ['minesweeper', 'game', 'chord', 'best times', 'custom'],
    summaryKo: '정품 WINMINE.EXE 스타일의 지뢰 찾기입니다. 초급·중급·고급 외에 사용자 지정 판 크기와 최고 기록 저장을 지원합니다.',
    summaryEn: 'Classic Windows 95 Minesweeper featuring Beginner, Intermediate, Expert, Custom boards, Chording, and saved Best Times.',
    stepsKo: [
      '좌클릭으로 칸을 열고, 우클릭으로 깃발(🚩)과 물음표(?) 표시를 순환합니다.',
      '숫자 칸 주변에 그 숫자만큼 깃발을 표시한 뒤 숫자 칸을 양클릭(또는 좌클릭 홀드)하면 주변 3×3 미개봉 칸이 한 번에 열립니다.',
      '[게임] → [사용자 지정...]에서 높이(8~24), 너비(8~30), 지뢰 개수를 자유롭게 설정할 수 있습니다.',
      '최고 기록을 경신하면 이름을 입력해 영구 저장할 수 있습니다.',
    ],
    stepsEn: [
      'Left-click to reveal a tile; right-click to cycle Flag and Question Mark.',
      'Once enough flags surround an open number, hold left-click or chord both buttons on it to open remaining neighbors.',
      'Use Game → Custom... to set height (8-24), width (8-30), and mine count.',
      'Beat a preset record to enter your name in Best Times.',
    ],
    glossaryIds: ['chord'],
    relatedIds: ['solitaire-guide'],
    action: { labelKo: '지뢰 찾기 실행', labelEn: 'Launch Minesweeper', appId: 'minesweeper' },
  },
  {
    id: 'solitaire-guide',
    bookId: 'apps-games',
    titleKo: '카드놀이 (Solitaire) 규칙 및 조작법',
    titleEn: 'Playing Solitaire (Klondike)',
    keywordsKo: ['카드놀이', '솔리테어', 'Solitaire', '게임', '카드 뒷면'],
    keywordsEn: ['solitaire', 'cards', 'klondike', 'game', 'deck'],
    summaryKo: 'Windows 95 정품 CARDS.DLL 아트워크를 사용한 클론다이크 카드놀이입니다.',
    summaryEn: 'Classic Klondike Solitaire using authentic Windows 95 CARDS.DLL card faces, classic deck backs, and the victory bouncing-cards cascade.',
    stepsKo: [
      '카드를 드래그해 빨강/검정 색상이 번갈아 내림차순(K→Q→J→...→A)이 되도록 쌓습니다.',
      '오른쪽 위 4개의 파운데이션에는 각 무늬별로 A부터 K까지 순서대로 올립니다.',
      '카드를 두 번 클릭하면 올릴 수 있는 파운데이션으로 자동 이동하며, 모든 카드가 뒤집히면 자동 완성을 사용할 수 있습니다.',
      '[게임] → [카드 뒷면...]에서 성, 해변, 로봇, 장미 등 클래식 카드 뒷면을 선택할 수 있습니다.',
    ],
    stepsEn: [
      'Drag cards onto tableau columns in alternating red/black descending order (K down to A).',
      'Build the four top-right foundations by suit from Ace up to King.',
      'Double-click any eligible card to send it to its foundation, and use Auto-Complete once all hidden cards are revealed.',
      'Open Game → Deck... to pick classic Windows 95 card backs.',
    ],
    relatedIds: ['minesweeper-guide'],
    action: { labelKo: '카드놀이 실행', labelEn: 'Launch Solitaire', appId: 'solitaire' },
  },
]

export const HELP_TOPICS_BY_ID: Record<string, HelpTopic> = Object.fromEntries(
  HELP_TOPICS.map((topic) => [topic.id, topic]),
)

export const HELP_BOOKMARKS_STORAGE_KEY = 'w95.help.bookmarks.v1'

export function loadHelpBookmarks(): string[] {
  try {
    const raw = window.localStorage.getItem(HELP_BOOKMARKS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === 'string' && id in HELP_TOPICS_BY_ID)
  } catch {
    return []
  }
}

export function saveHelpBookmarks(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(HELP_BOOKMARKS_STORAGE_KEY, JSON.stringify(ids))
  } catch {
    // ignore storage errors
  }
}

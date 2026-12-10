import type { Locale } from './types'

export const TRANSLATIONS = {
  en: {
    // Shell & Taskbar
    'shell.start': 'Start',
    'shell.shutDownMenu': 'Shut Down...',
    'shell.shutDownTitle': 'Shut Down Windows',
    'shell.shutDownMessage': "It's now safe to turn off your computer.",
    'shell.pageTitle': 'Windows 95 React',

    // Start Menu
    'start.programs': 'Programs',
    'start.accessories': 'Accessories',
    'start.startup': 'StartUp',
    'start.documents': 'Documents',
    'start.settings': 'Settings',
    'start.printers': 'Printers',
    'start.taskbar': 'Taskbar...',
    'start.find': 'Find',
    'start.findFiles': 'Files or Folders...',
    'start.help': 'Help',
    'start.run': 'Run...',
    'start.empty': '(Empty)',

    // Common Buttons
    'common.ok': 'OK',
    'common.cancel': 'Cancel',
    'common.apply': 'Apply',
    'common.close': 'Close',

    // Menubar
    'menu.file': 'File',
    'menu.edit': 'Edit',
    'menu.view': 'View',
    'menu.search': 'Search',
    'menu.help': 'Help',

    // Statusbar
    'status.objects': '{count} object(s)',
    'status.bytes': '{count} bytes',

    // App Titles & Labels
    'app.welcome.title': 'Welcome',
    'app.computer.title': 'My Computer',
    'app.recycle.title': 'Recycle Bin',
    'app.notepad.title': 'Untitled - Notepad',
    'app.notepad.short': 'Notepad',
    'app.help.title': 'Windows Help',
    'app.help.short': 'Help',
    'app.controlPanel.title': 'Control Panel',
    'app.regional.title': 'Regional Settings Properties',
    'app.regional.short': 'Regional Settings',
    'app.find.title': 'Find: All Files',
    'app.run.title': 'Run',

    // Welcome App
    'welcome.heading': 'Welcome to',
    'welcome.tipTitle': 'Did you know...',
    'welcome.body1':
      'Double-click desktop icons or open the Start menu to launch programs. Drag a title bar to move a window, or double-click it to maximize.',
    'welcome.body2':
      'You can switch the system language between English and Korean in Start → Settings → Control Panel → Regional Settings.',

    // My Computer
    'computer.floppy': '3½ Floppy (A:)',
    'computer.driveC': '(C:)',
    'computer.controlPanel': 'Control Panel',
    'computer.printers': 'Printers',

    // Notepad
    'notepad.defaultText': 'Welcome to Notepad.\r\n\r\nEdit this text like it is 1995.',

    // Help
    'help.placeholder':
      'Help topics are not wired up yet. Open Start → Settings → Control Panel → Regional Settings to change the display language.',

    // Control Panel
    'cp.dateTime': 'Date/Time',
    'cp.dateTimeDesc': 'Changes the date, time, and time zone information.',
    'cp.display': 'Display',
    'cp.displayDesc': 'Changes the appearance of your desktop and screen saver.',
    'cp.keyboard': 'Keyboard',
    'cp.keyboardDesc': 'Changes keyboard settings such as repeat rate.',
    'cp.mouse': 'Mouse',
    'cp.mouseDesc': 'Changes mouse settings such as button configuration.',
    'cp.network': 'Network',
    'cp.networkDesc': 'Configures network hardware and software.',
    'cp.regional': 'Regional Settings',
    'cp.regionalDesc': 'Changes display language and regional formats (English / 한국어).',
    'cp.sounds': 'Sounds',
    'cp.soundsDesc': 'Assigns sounds to system events.',

    // Regional Settings Dialog
    'regional.tabGeneral': 'Regional Settings',
    'regional.intro':
      'Select the display language for Windows 95. Menus, desktop icons, window titles, and the taskbar clock will update immediately.',
    'regional.languageLabel': 'Display Language:',
    'regional.langEn': 'English (United States)',
    'regional.langKo': '한국어 (대한민국)',
    'regional.previewGroup': 'Appearance Preview',
    'regional.previewTime': 'Time sample:',
    'regional.previewDate': 'Date sample:',
    'regional.previewUi': 'UI sample:',
    'regional.previewUiValue': 'Start · My Computer · Control Panel',
    'regional.hint': 'Double-click Regional Settings in Control Panel anytime to switch languages.',

    // Run Dialog
    'run.description':
      'Type the name of a program, folder, or document, and Windows will open it for you.',
    'run.openLabel': 'Open:',
    'run.examples': 'Examples: notepad, control, regional, computer, find, help',
    'run.notFound': "Cannot find the file '{name}' (or one of its components).",

    // Find App
    'find.tabName': 'Name & Location',
    'find.namedLabel': 'Named:',
    'find.lookInLabel': 'Look in:',
    'find.lookInValue': '(C:) Windows 95 Programs',
    'find.findNow': 'Find Now',
    'find.newSearch': 'New Search',
    'find.colName': 'Name',
    'find.colId': 'Command',
    'find.emptyResult': 'No matching programs found.',
    'find.foundCount': '{count} file(s) found',
  },
  ko: {
    // Shell & Taskbar
    'shell.start': '시작',
    'shell.shutDownMenu': '시스템 종료(U)...',
    'shell.shutDownTitle': 'Windows 종료',
    'shell.shutDownMessage': '이제 컴퓨터 전원을 끄셔도 됩니다.',
    'shell.pageTitle': 'Windows 95 React (한국어)',

    // Start Menu
    'start.programs': '프로그램(P)',
    'start.accessories': '보조프로그램',
    'start.startup': '시작프로그램',
    'start.documents': '문서(D)',
    'start.settings': '설정(S)',
    'start.printers': '프린터(P)',
    'start.taskbar': '작업 표시줄(T)...',
    'start.find': '찾기(F)',
    'start.findFiles': '파일 또는 폴더(F)...',
    'start.help': '도움말(H)',
    'start.run': '실행(R)...',
    'start.empty': '(비어 있음)',

    // Common Buttons
    'common.ok': '확인',
    'common.cancel': '취소',
    'common.apply': '적용',
    'common.close': '닫기',

    // Menubar
    'menu.file': '파일(F)',
    'menu.edit': '편집(E)',
    'menu.view': '보기(V)',
    'menu.search': '검색(S)',
    'menu.help': '도움말(H)',

    // Statusbar
    'status.objects': '{count}개 개체',
    'status.bytes': '{count}바이트',

    // App Titles & Labels
    'app.welcome.title': 'Windows 95 시작',
    'app.computer.title': '내 컴퓨터',
    'app.recycle.title': '휴지통',
    'app.notepad.title': '제목 없음 - 메모장',
    'app.notepad.short': '메모장',
    'app.help.title': 'Windows 도움말',
    'app.help.short': '도움말',
    'app.controlPanel.title': '제어판',
    'app.regional.title': '국가별 설정 등록 정보',
    'app.regional.short': '국가별 설정',
    'app.find.title': '찾기: 모든 파일',
    'app.run.title': '실행',

    // Welcome App
    'welcome.heading': '환영합니다 —',
    'welcome.tipTitle': '알고 계십니까...',
    'welcome.body1':
      '바탕화면 아이콘을 두 번 클릭하거나 시작 메뉴에서 프로그램을 실행할 수 있습니다. 제목 표시줄을 끌어 창을 이동하고, 두 번 클릭해 최대화해 보세요.',
    'welcome.body2':
      '시작 → 설정 → 제어판 → 국가별 설정에서 언제든지 영어와 한국어 간 표시 언어를 전환할 수 있습니다.',

    // My Computer
    'computer.floppy': '3.5 플로피 (A:)',
    'computer.driveC': '(C:)',
    'computer.controlPanel': '제어판',
    'computer.printers': '프린터',

    // Notepad
    'notepad.defaultText': '메모장에 오신 것을 환영합니다.\r\n\r\n1995년처럼 글을 작성해 보세요.',

    // Help
    'help.placeholder':
      '도움말 항목은 아직 준비 중입니다. 시작 → 설정 → 제어판 → 국가별 설정에서 표시 언어를 변경할 수 있습니다.',

    // Control Panel
    'cp.dateTime': '날짜/시간',
    'cp.dateTimeDesc': '날짜, 시간 및 표준 시간대 정보를 변경합니다.',
    'cp.display': '디스플레이',
    'cp.displayDesc': '바탕 화면 및 화면 보호기의 모양을 변경합니다.',
    'cp.keyboard': '키보드',
    'cp.keyboardDesc': '키 반복 속도 등 키보드 설정을 변경합니다.',
    'cp.mouse': '마우스',
    'cp.mouseDesc': '단추 구성 등 마우스 설정을 변경합니다.',
    'cp.network': '네트워크',
    'cp.networkDesc': '네트워크 하드웨어 및 소프트웨어를 구성합니다.',
    'cp.regional': '국가별 설정',
    'cp.regionalDesc': '표시 언어 및 국가별 형식을 변경합니다 (English / 한국어).',
    'cp.sounds': '사운드',
    'cp.soundsDesc': '시스템 이벤트에 소리를 지정합니다.',

    // Regional Settings Dialog
    'regional.tabGeneral': '국가별 설정',
    'regional.intro':
      'Windows 95의 표시 언어를 선택하십시오. 메뉴, 바탕화면 아이콘, 창 제목, 작업 표시줄 시계가 즉시 번역됩니다.',
    'regional.languageLabel': '표시 언어(L):',
    'regional.langEn': 'English (United States)',
    'regional.langKo': '한국어 (대한민국)',
    'regional.previewGroup': '모양 미리 보기',
    'regional.previewTime': '시간 형식:',
    'regional.previewDate': '날짜 형식:',
    'regional.previewUi': 'UI 예시:',
    'regional.previewUiValue': '시작 · 내 컴퓨터 · 제어판',
    'regional.hint': '제어판에서 국가별 설정을 두 번 클릭하면 언제든 언어를 변경할 수 있습니다.',

    // Run Dialog
    'run.description':
      '열려는 프로그램, 폴더 또는 문서 이름을 입력하면 Windows에서 열어 줍니다.',
    'run.openLabel': '열기(O):',
    'run.examples': '예시: notepad, control, regional, computer, find, help',
    'run.notFound': "'{name}' 파일(또는 구성 요소 중 하나)을 찾을 수 없습니다.",

    // Find App
    'find.tabName': '이름 및 위치',
    'find.namedLabel': '이름(N):',
    'find.lookInLabel': '찾는 위치(L):',
    'find.lookInValue': '(C:) Windows 95 프로그램',
    'find.findNow': '지금 찾기(I)',
    'find.newSearch': '새 검색(W)',
    'find.colName': '이름',
    'find.colId': '명령',
    'find.emptyResult': '일치하는 프로그램이 없습니다.',
    'find.foundCount': '{count}개 파일 찾음',
  },
} as const satisfies Record<Locale, Record<string, string>>

export type TranslationKey = keyof typeof TRANSLATIONS.en

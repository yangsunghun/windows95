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
    'start.games': 'Games',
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
    'menu.new': 'New',
    'menu.open': 'Open',
    'menu.saveAs': 'Save As...',
    'menu.close': 'Close',
    'menu.exit': 'Exit',
    'menu.undo': 'Undo',
    'menu.cut': 'Cut',
    'menu.copy': 'Copy',
    'menu.paste': 'Paste',
    'menu.delete': 'Delete',
    'menu.selectAll': 'Select All',
    'menu.invertSelection': 'Invert Selection',
    'menu.timeDate': 'Time/Date',
    'menu.wordWrap': 'Word Wrap',
    'menu.find': 'Find...',
    'menu.findNext': 'Find Next',
    'menu.statusBar': 'Status Bar',
    'menu.largeIcons': 'Large Icons',
    'menu.smallIcons': 'Small Icons',
    'menu.details': 'Details',
    'menu.refresh': 'Refresh',
    'menu.emptyRecycle': 'Empty Recycle Bin',
    'menu.newSearch': 'New Search',
    'menu.helpTopics': 'Help Topics',
    'menu.aboutWindows': 'About Windows 95',
    'menu.aboutNotepad': 'About Notepad',
    'menu.aboutMinesweeper': 'About Minesweeper',
    'menu.colName': 'Name',
    'menu.colDesc': 'Description',
    'notepad.findPlaceholder': 'Find what:',
    'notepad.findButton': 'Find Next',
    'notepad.notFound': "Cannot find '{text}'.",
    'notepad.aboutMessage': 'Notepad for Windows 95 React.\nA classic plain-text editor.',
    'minesweeper.aboutMessage': 'Minesweeper for Windows 95 React.\nLeft-click to reveal, right-click to flag.',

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
    'app.minesweeper.title': 'Minesweeper',
    'app.calculator.title': 'Calculator',
    'app.paint.title': 'untitled - Paint',
    'app.paint.short': 'Paint',
    'app.wordpad.title': 'Document - WordPad',
    'app.wordpad.short': 'WordPad',

    // Welcome App
    'welcome.heading': 'Welcome to',
    'welcome.tipTitle': 'Did you know...',
    'welcome.tour': 'Windows Tour',
    'welcome.whatsNew': "What's New",
    'welcome.onlineReg': 'Online Registration',
    'welcome.nextTip': 'Next Tip',
    'welcome.showNextTime': 'Show this Welcome Screen next time you start Windows',
    'welcome.tip1':
      'You can get Help on any item in a dialog box by clicking the question mark (?) button on the title bar, and then clicking the item.',
    'welcome.tip2':
      'You can switch the display language between English and Korean anytime in Start → Settings → Control Panel → Regional Settings.',
    'welcome.tip3':
      'You can drag any window by its title bar, and double-click the title bar to quickly maximize or restore it.',
    'welcome.tip4':
      'To launch a program directly by command name (like notepad or winmine), click Start and choose Run...',
    'welcome.tip5':
      'You can open multiple Notepad windows at the same time and switch between them on the taskbar.',
    'welcome.tourTitle': 'Windows 95 Tour',
    'welcome.tourBody':
      'Click the Start button in the lower-left corner to open Programs, Settings, Find, and Run. You can also explore My Computer or play Minesweeper under Games.',
    'welcome.whatsNewTitle': "What's New in Windows 95",
    'welcome.whatsNewBody':
      'Windows 95 introduces the Start button, taskbar, desktop icons, Control Panel with Regional Settings, Run, and Find.',
    'welcome.regTitle': 'Online Registration',
    'welcome.regBody':
      'Online Registration requires a 14.4 kbps modem connected to Microsoft Network. You can safely skip this step for now.',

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

    // Minesweeper
    'mine.menuGame': 'Game',
    'mine.newGame': 'New',
    'mine.beginner': 'Beginner',
    'mine.intermediate': 'Intermediate',
    'mine.expert': 'Expert',
    'mine.exit': 'Exit',

    // Calculator
    'calc.standard': 'Standard',
    'calc.scientific': 'Scientific',
    'calc.about': 'About Calculator',
    'calc.aboutMessage': 'Calculator for Windows 95 React.\nSupports standard arithmetic, memory keys, and keyboard input.',
    'calc.errDivZero': 'Cannot divide by zero.',
    'calc.errInvalid': 'Invalid input for function.',

    // Paint
    'paint.menuImage': 'Image',
    'paint.repeat': 'Repeat',
    'paint.toolbox': 'Tool Box',
    'paint.colorBox': 'Color Box',
    'paint.zoom2x': 'Zoom 200%',
    'paint.flipH': 'Flip Horizontal',
    'paint.flipV': 'Flip Vertical',
    'paint.invertColors': 'Invert Colors',
    'paint.clearImage': 'Clear Image',
    'paint.about': 'About Paint',
    'paint.aboutMessage': 'Paint for Windows 95 React.\nLeft-click uses foreground color, right-click uses background color.',
    'paint.swapColors': 'Swap foreground / background colors',
    'paint.statusHelp': 'For Help, click Help Topics on the Help Menu.',

    // WordPad
    'wordpad.menuInsert': 'Insert',
    'wordpad.menuFormat': 'Format',
    'wordpad.print': 'Print...',
    'wordpad.toolbar': 'Toolbar',
    'wordpad.formatBar': 'Format Bar',
    'wordpad.ruler': 'Ruler',
    'wordpad.dateTime': 'Date and Time...',
    'wordpad.bold': 'Bold',
    'wordpad.italic': 'Italic',
    'wordpad.underline': 'Underline',
    'wordpad.color': 'Color',
    'wordpad.alignLeft': 'Align Left',
    'wordpad.alignCenter': 'Center',
    'wordpad.alignRight': 'Align Right',
    'wordpad.bulletStyle': 'Bullet Style',
    'wordpad.about': 'About WordPad',
    'wordpad.aboutMessage': 'WordPad for Windows 95 React.\nRich text word processor with fonts, alignment, and bullets.',
    'wordpad.statusHelp': 'For Help, press F1',

    // Desktop Context Menu
    'ctx.arrangeIcons': 'Arrange Icons',
    'ctx.byName': 'by Name',
    'ctx.byType': 'by Type',
    'ctx.bySize': 'by Size',
    'ctx.byDate': 'by Date',
    'ctx.autoArrange': 'Auto Arrange',
    'ctx.lineUpIcons': 'Line up Icons',
    'ctx.paste': 'Paste',
    'ctx.pasteShortcut': 'Paste Shortcut',
    'ctx.new': 'New',
    'ctx.newFolder': 'Folder',
    'ctx.newShortcut': 'Shortcut',
    'ctx.newTextDoc': 'Text Document',
    'ctx.properties': 'Properties',
    'ctx.open': 'Open',
    'ctx.cut': 'Cut',
    'ctx.copy': 'Copy',
    'ctx.createShortcut': 'Create Shortcut',
    'ctx.delete': 'Delete',
    'ctx.rename': 'Rename',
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
    'start.games': '게임',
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
    'menu.new': '새로 만들기(N)',
    'menu.open': '열기(O)',
    'menu.saveAs': '다른 이름으로 저장(A)...',
    'menu.close': '닫기(C)',
    'menu.exit': '끝내기(X)',
    'menu.undo': '실행 취소(U)',
    'menu.cut': '잘라내기(T)',
    'menu.copy': '복사(C)',
    'menu.paste': '붙여넣기(P)',
    'menu.delete': '삭제(L)',
    'menu.selectAll': '모두 선택(A)',
    'menu.invertSelection': '선택 영역 반전(I)',
    'menu.timeDate': '시간/날짜(D)',
    'menu.wordWrap': '자동 줄 바꿈(W)',
    'menu.find': '찾기(F)...',
    'menu.findNext': '다음 찾기(N)',
    'menu.statusBar': '상태 표시줄(S)',
    'menu.largeIcons': '큰 아이콘(G)',
    'menu.smallIcons': '작은 아이콘(M)',
    'menu.details': '자세히(D)',
    'menu.refresh': '새로 고침(R)',
    'menu.emptyRecycle': '휴지통 비우기(B)',
    'menu.newSearch': '새 검색(N)',
    'menu.helpTopics': '도움말 항목(H)',
    'menu.aboutWindows': 'Windows 95 정보(A)',
    'menu.aboutNotepad': '메모장 정보(A)',
    'menu.aboutMinesweeper': '지뢰 찾기 정보(A)',
    'menu.colName': '이름',
    'menu.colDesc': '설명',
    'notepad.findPlaceholder': '찾을 내용:',
    'notepad.findButton': '다음 찾기',
    'notepad.notFound': "'{text}'을(를) 찾을 수 없습니다.",
    'notepad.aboutMessage': 'Windows 95 React 메모장\n클래식 텍스트 편집기입니다.',
    'minesweeper.aboutMessage': 'Windows 95 React 지뢰 찾기\n좌클릭으로 열기, 우클릭으로 깃발을 표시합니다.',

    // Statusbar
    'status.objects': '{count}개 개체',
    'status.bytes': '{count}바이트',

    // App Titles & Labels
    'app.welcome.title': 'Windows 95',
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
    'app.minesweeper.title': '지뢰 찾기',
    'app.calculator.title': '계산기',
    'app.paint.title': '제목 없음 - 그림판',
    'app.paint.short': '그림판',
    'app.wordpad.title': '문서 - 워드패드',
    'app.wordpad.short': '워드패드',

    // Welcome App
    'welcome.heading': '를 시작합니다.',
    'welcome.tipTitle': '알고 계십니까...',
    'welcome.tour': 'Windows 자습서(W)',
    'welcome.whatsNew': '새로운 기능(N)',
    'welcome.onlineReg': '온라인 등록(O)',
    'welcome.nextTip': '다음 내용(T)',
    'welcome.showNextTime': 'Windows를 시작할 때마다 이 화면 표시(S)',
    'welcome.tip1':
      '제목 표시줄의 물음표(?) 단추를 누르고 항목을 선택하면 대화 상자의 각 항목에 대한 도움말을 볼 수 있습니다.',
    'welcome.tip2':
      '시작 → 설정 → 제어판 → 국가별 설정에서 언제든지 영어와 한국어 간 표시 언어를 전환할 수 있습니다.',
    'welcome.tip3':
      '제목 표시줄을 끌어 창을 이동할 수 있으며, 제목 표시줄을 두 번 클릭하면 빠르게 최대화하거나 원래 크기로 복원할 수 있습니다.',
    'welcome.tip4':
      'notepad 또는 winmine 같은 명령어로 프로그램을 바로 실행하려면 시작 단추를 누른 다음 실행을 선택하십시오.',
    'welcome.tip5':
      '메모장 창을 여러 개 동시에 열어 두고, 화면 아래 작업 표시줄에서 클릭해 자유롭게 전환할 수 있습니다.',
    'welcome.tourTitle': 'Windows 95 자습서',
    'welcome.tourBody':
      '화면 왼쪽 아래의 시작 단추를 클릭하면 프로그램, 설정, 찾기, 실행 메뉴를 열 수 있습니다. 프로그램 → 게임에서 지뢰 찾기도 즐길 수 있습니다.',
    'welcome.whatsNewTitle': 'Windows 95의 새로운 기능',
    'welcome.whatsNewBody':
      'Windows 95에는 시작 단추, 작업 표시줄, 바탕화면 아이콘, 국가별 설정이 포함된 제어판, 실행 및 찾기 기능이 포함되어 있습니다.',
    'welcome.regTitle': '온라인 등록',
    'welcome.regBody':
      '온라인 등록을 진행하려면 14.4 kbps 모뎀이 필요합니다. 지금은 이 단계를 건너뛰셔도 됩니다.',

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

    // Minesweeper
    'mine.menuGame': '게임(G)',
    'mine.newGame': '새 게임(N)',
    'mine.beginner': '초급(B)',
    'mine.intermediate': '중급(I)',
    'mine.expert': '고급(E)',
    'mine.exit': '끝내기(X)',

    // Calculator
    'calc.standard': '일반용(T)',
    'calc.scientific': '공학용(S)',
    'calc.about': '계산기 정보(A)',
    'calc.aboutMessage': 'Windows 95 React 계산기\n사칙연산, 메모리(MC/MR/MS/M+) 및 키보드 입력을 지원합니다.',
    'calc.errDivZero': '0으로 나눌 수 없습니다.',
    'calc.errInvalid': '잘못된 함수 입력입니다.',

    // Paint
    'paint.menuImage': '이미지(I)',
    'paint.repeat': '반복(R)',
    'paint.toolbox': '도구 상자(T)',
    'paint.colorBox': '색상표(C)',
    'paint.zoom2x': '200% 확대(Z)',
    'paint.flipH': '좌우 대칭(H)',
    'paint.flipV': '상하 대칭(V)',
    'paint.invertColors': '색 반전(I)',
    'paint.clearImage': '이미지 지우기(C)',
    'paint.about': '그림판 정보(A)',
    'paint.aboutMessage': 'Windows 95 React 그림판\n좌클릭은 전경색, 우클릭은 배경색으로 그립니다.',
    'paint.swapColors': '전경색 / 배경색 바꾸기',
    'paint.statusHelp': '도움말을 보려면 [도움말] 메뉴의 [도움말 항목]을 클릭하십시오.',

    // WordPad
    'wordpad.menuInsert': '삽입(I)',
    'wordpad.menuFormat': '서식(O)',
    'wordpad.print': '인쇄(P)...',
    'wordpad.toolbar': '도구 모음(T)',
    'wordpad.formatBar': '서식 모음(F)',
    'wordpad.ruler': '눈금자(R)',
    'wordpad.dateTime': '날짜 및 시간(D)...',
    'wordpad.bold': '굵게(B)',
    'wordpad.italic': '기울임꼴(I)',
    'wordpad.underline': '밑줄(U)',
    'wordpad.color': '색상',
    'wordpad.alignLeft': '왼쪽 맞춤',
    'wordpad.alignCenter': '가운데 맞춤',
    'wordpad.alignRight': '오른쪽 맞춤',
    'wordpad.bulletStyle': '글머리 기호',
    'wordpad.about': '워드패드 정보(A)',
    'wordpad.aboutMessage': 'Windows 95 React 워드패드\n글꼴, 크기, 정렬, 글머리 기호를 지원하는 문서 편집기입니다.',
    'wordpad.statusHelp': '도움말을 보려면 F1 키를 누르십시오.',

    // Desktop Context Menu
    'ctx.arrangeIcons': '아이콘 정렬(I)',
    'ctx.byName': '이름순(N)',
    'ctx.byType': '종류별(T)',
    'ctx.bySize': '크기별(S)',
    'ctx.byDate': '날짜별(D)',
    'ctx.autoArrange': '자동 정렬(A)',
    'ctx.lineUpIcons': '아이콘 줄 맞추기(L)',
    'ctx.paste': '붙여넣기(P)',
    'ctx.pasteShortcut': '바로 가기 붙여넣기(S)',
    'ctx.new': '새로 만들기(W)',
    'ctx.newFolder': '폴더(F)',
    'ctx.newShortcut': '바로 가기(S)',
    'ctx.newTextDoc': '텍스트 문서',
    'ctx.properties': '등록 정보(R)',
    'ctx.open': '열기(O)',
    'ctx.cut': '잘라내기(T)',
    'ctx.copy': '복사(C)',
    'ctx.createShortcut': '바로 가기 만들기(S)',
    'ctx.delete': '삭제(D)',
    'ctx.rename': '이름 바꾸기(M)',
  },
} as const satisfies Record<Locale, Record<string, string>>

export type TranslationKey = keyof typeof TRANSLATIONS.en

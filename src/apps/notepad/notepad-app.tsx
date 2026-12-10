export function NotepadApp() {
  return (
    <div className="w95-shell-app">
      <div className="w95-menubar">
        <span className="w95-menubar__item">
          <u>F</u>ile
        </span>
        <span className="w95-menubar__item">
          <u>E</u>dit
        </span>
        <span className="w95-menubar__item">
          <u>S</u>earch
        </span>
        <span className="w95-menubar__item">
          <u>H</u>elp
        </span>
      </div>
      <div className="w95-notepad-wrap w95-bevel-in">
        <textarea
          className="w95-notepad"
          defaultValue={'Welcome to Notepad.\r\n\r\nEdit this text like it is 1995.'}
          spellCheck={false}
        />
      </div>
    </div>
  )
}

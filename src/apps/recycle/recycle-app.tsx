export function RecycleApp() {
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
          <u>V</u>iew
        </span>
        <span className="w95-menubar__item">
          <u>H</u>elp
        </span>
      </div>
      <div className="w95-explorer-view w95-bevel-in" />
      <div className="w95-statusbar">
        <div className="w95-statusbar__pane w95-tray">0 object(s)</div>
        <div className="w95-statusbar__pane w95-tray">0 bytes</div>
      </div>
    </div>
  )
}

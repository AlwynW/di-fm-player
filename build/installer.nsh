; Custom NSIS hooks for the DI.FM Player installer.
;
; Adds an extra page after installation asking whether the app should launch
; automatically when the user signs in to Windows. The choice is stored as a
; per-user "Run" registry value pointing at the installed executable, and is
; removed again on uninstall.
;
; Note: this file is included in both the installer and uninstaller build
; passes, so anything pass-specific (the finish-page functions) lives inside
; the customFinishPage macro, which is only expanded for the installer.

!include "LogicLib.nsh"
!include "nsDialogs.nsh"

!define AUTOSTART_ROOT "HKCU"
!define AUTOSTART_KEY "Software\Microsoft\Windows\CurrentVersion\Run"

; Custom finish page: a single "start on system startup" checkbox.
!macro customFinishPage
  Var AutoStartCheckbox
  Var AutoStartState

  Function AutoStartPageCreate
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 24u "${PRODUCT_NAME} has been installed. You can have it open automatically every time you sign in to Windows."
    Pop $0

    ${NSD_CreateCheckbox} 0 36u 100% 12u "Start ${PRODUCT_NAME} when I sign in to Windows"
    Pop $AutoStartCheckbox

    nsDialogs::Show
  FunctionEnd

  Function AutoStartPageLeave
    ${NSD_GetState} $AutoStartCheckbox $AutoStartState
    ${If} $AutoStartState == ${BST_CHECKED}
      WriteRegStr ${AUTOSTART_ROOT} "${AUTOSTART_KEY}" "${PRODUCT_NAME}" '"$INSTDIR\${APP_FILENAME}.exe"'
    ${Else}
      DeleteRegValue ${AUTOSTART_ROOT} "${AUTOSTART_KEY}" "${PRODUCT_NAME}"
    ${EndIf}
  FunctionEnd

  Page custom AutoStartPageCreate AutoStartPageLeave
!macroend

; Remove the autostart entry when the app is uninstalled.
!macro customUnInstall
  DeleteRegValue ${AUTOSTART_ROOT} "${AUTOSTART_KEY}" "${PRODUCT_NAME}"
!macroend

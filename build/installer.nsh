; Custom NSIS hooks for the DI.FM Player installer.
;
; Adds an extra page after installation with options to launch the app now
; and/or register it to start when the user signs in to Windows.
;
; Note: this file is included in both the installer and uninstaller build
; passes, so anything pass-specific (the finish-page functions) lives inside
; the customFinishPage macro, which is only expanded for the installer.

!include "LogicLib.nsh"
!include "nsDialogs.nsh"

!define AUTOSTART_KEY "Software\Microsoft\Windows\CurrentVersion\Run"

; Custom finish page: run now + start on system startup checkboxes.
!macro customFinishPage
  Var RunNowCheckbox
  Var RunNowState
  Var AutoStartCheckbox
  Var AutoStartState

  Function AutoStartPageCreate
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 24u "${PRODUCT_NAME} has been installed."
    Pop $0

    ${NSD_CreateCheckbox} 0 28u 100% 12u "Run ${PRODUCT_NAME} now"
    Pop $RunNowCheckbox
    ${NSD_SetState} $RunNowCheckbox ${BST_CHECKED}

    ${NSD_CreateCheckbox} 0 48u 100% 12u "Start ${PRODUCT_NAME} when I sign in to Windows"
    Pop $AutoStartCheckbox

    nsDialogs::Show
  FunctionEnd

  Function AutoStartPageLeave
    ${NSD_GetState} $RunNowCheckbox $RunNowState
    ${If} $RunNowState == ${BST_CHECKED}
      ${If} ${isUpdated}
        StrCpy $1 "--updated"
      ${Else}
        StrCpy $1 ""
      ${EndIf}
      ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
    ${EndIf}

    ${NSD_GetState} $AutoStartCheckbox $AutoStartState
    ; HKCU + SetShellVarContext current: write to the installing user's Run key,
    ; not the admin hive when the installer is elevated. Quoted path is required
    ; because APP_EXECUTABLE_FILENAME contains spaces.
    SetShellVarContext current
    ${If} $AutoStartState == ${BST_CHECKED}
      WriteRegStr HKCU "${AUTOSTART_KEY}" "${PRODUCT_NAME}" "$\"$INSTDIR\${APP_EXECUTABLE_FILENAME}$\""
    ${Else}
      DeleteRegValue HKCU "${AUTOSTART_KEY}" "${PRODUCT_NAME}"
    ${EndIf}
  FunctionEnd

  Page custom AutoStartPageCreate AutoStartPageLeave
!macroend

; Remove the autostart entry when the app is uninstalled.
!macro customUnInstall
  SetShellVarContext current
  DeleteRegValue HKCU "${AUTOSTART_KEY}" "${PRODUCT_NAME}"
!macroend
